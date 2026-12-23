# M4 — Security Foundation and Identity Report

**Date:** 23 December 2026  
**Status:** COMPLETED for local M4 acceptance criteria. Live Cognito integration is not verified. Production readiness is not claimed.

## Implemented architecture

NestJS identity module with:

- Access-token verification against JWKS (`jose`)
- Internal principal resolution by Cognito `sub`
- Database role grants and permission catalogue
- Application session metadata keyed by hashed `jti`
- Guard chain: JWT → session → active role → permission → object scope
- M3 problem+json, success envelope, audit writer and idempotency

Canonical routes follow LLD §3.5: `GET /api/v1/me`, `POST /api/v1/auth/logout`, `POST /api/v1/session/active-role`.

## Authentication flow

1. Extract `Authorization: Bearer` only. Query-string tokens are rejected.
2. Verify RS256 signature, issuer, `exp`, `nbf` when present, `token_use=access`, `client_id`, `sub` and `jti`.
3. Reject ID tokens.
4. Resolve `identity.user_profile` by `cognito_sub`. Missing mapping returns 401.
5. Reject `SUSPENDED`, `DISABLED` and `DELETION_PENDING` principals.
6. Bind or reuse an application session. Revoked or expired sessions return 401 `AUTH.SESSION_REVOKED`.

Local/test uses `AUTH_MODE=local` and signed test tokens. Staging/production require Cognito configuration.

## Authorization flow

- Roles and permissions come from PostgreSQL, not from client or Cognito custom attributes.
- Deny by default. `@RequirePermissions()` and `@RequireActiveRole()` are explicit.
- Seller business permissions require `seller_access_status=APPROVED`.
- Admin routes require `identity_kind=ADMIN`, an active `admin_identity` row and an `ADMIN` grant.
- Users cannot grant roles to themselves. There is no public Admin registration API.
- Object-scope foundation compares a route owner parameter with the authenticated `userId`. Full Buyer/Seller tenant ownership and RLS remain later work.

## Database entities and migration

Migration: `IdentityFoundation1730000000004`

| Table | Purpose |
|---|---|
| `identity.user_profile` | Internal principal; unique `cognito_sub`; status; role version |
| `identity.role` / `identity.permission` / `identity.role_permission` | RBAC catalogue |
| `identity.role_grant` | Active grant uniqueness per user/role/scope |
| `identity.admin_identity` | Separate Admin provisioning record |
| `identity.session` | Session metadata; hashed `jti` only |
| `identity.session_audit` | Append-only session events; never raw tokens |

Runtime roles are not table owners. `sabkuch_api` has no DELETE on identity tables. `session_audit` is append-only.

## Session and revocation semantics

- Cognito issues and refreshes tokens. This API does not issue tokens and does not store refresh tokens.
- Logout revokes the current application session and writes session audit plus M3 audit.
- Role revocation and account suspension also revoke active sessions for that user.
- Deleting or revoking a local session does **not** instantly destroy an already-issued JWT. The JWT remains cryptographically valid until expiry, but the backend rejects the revoked session.
- If a token was never used, no session row exists yet. After grant revocation, a later request can create a session and then fail authorization with 403.

## Security controls

- Fail-closed JWT and JWKS handling, including cache TTL, unknown-`kid` refresh and fetch cooldown
- Consistent 401/403 problem+json without verification internals
- Admin fail-closed
- Audit of principal creation, role grant/revoke, suspension and logout
- Audit writer still rejects token-like keys
- Production/staging startup fails without real Cognito configuration
- Health and app-config remain public; all other current routes require authentication unless explicitly marked public

Rate limiting: LLD assigns coarse IP throttles to API Gateway/WAF. No arbitrary application rate limit was added. Application OTP/device limits remain deferred with the OTP milestone. Integration point: existing 429 `RATE_LIMIT.EXCEEDED` mapping.

## API endpoints implemented

- `GET /api/v1/me`
- `POST /api/v1/auth/logout`
- `POST /api/v1/session/active-role`

Not implemented: register, OTP, refresh, Buyer/Seller profile, Admin dashboard.

## Tests executed and actual results

Local run on 23 December 2026:

- `pnpm format` / `pnpm format:check`: passed
- `pnpm lint`: passed
- `pnpm typecheck`: passed
- `pnpm build`: passed
- `pnpm test:unit`: domain-kernel 8 passed; backend 22 passed; observability 1 passed
- `pnpm test:migrations`: 1 passed, including empty apply, rollback of M4 and re-apply
- `pnpm test:integration`: 23 passed
- `pnpm test:e2e`: 6 passed, including `GET /api/v1/me` 401 without a token
- `pnpm secret:scan`: passed
- Failed tests: none
- Skipped tests: none

JWT unit tests cover valid access token, expiry, invalid signature, wrong issuer, wrong client, ID token, malformed token, unknown `kid`, JWKS unavailable, key rotation and `alg=none`.

## Files created

- `services/backend/src/infrastructure/database/migrations/1730000000004-IdentityFoundation.ts`
- Identity entities, `typeorm-identity.repository.ts`
- `services/backend/src/modules/identity/**`
- `services/backend/src/test/auth-test-keys.ts`
- `services/backend/src/test/integration/identity.integration.spec.ts`
- `docs/decisions/ADR-M4-001-security-identity-foundation.md`
- `docs/milestones/M4_SECURITY_IDENTITY_REPORT.md`

## Files modified

- Backend config, TypeORM options, app module, health/app-config public markers, idempotency principal scope
- `.env.example`, CI workflow, OpenAPI, migration test, API foundation test, e2e contract test
- `docs/PROJECT_PROGRESS_TRACKER.md`, `docs/DECISION_LOG.md`, `docs/COGNITO_TEST_ENVIRONMENT.md`

## Deferred work

- OTP register/verify, refresh rotation and reuse detection
- Cognito token issuance
- Admin BFF, CSRF, MFA/step-up
- App attestation
- PostgreSQL RLS and full Buyer/Seller object ownership
- Protected phone/email columns
- Application rate-limit policy beyond documented edge controls
- Live Cognito test User Pool verification

## Known limitations

- Local tests use mocked JWKS and signed test tokens.
- No dedicated AWS test User Pool was available.
- Principal provisioning is an internal service for tests and later onboarding; there is no public signup API.
- Seller A / Buyer A isolation is proven only at the M4 object-scope foundation, not with profile/order tables.

## Configuration required for AWS integration

Set `AUTH_MODE=cognito` plus:

- `AWS_REGION=ap-south-1`
- `COGNITO_USER_POOL_ID`
- `COGNITO_ISSUER=https://cognito-idp.ap-south-1.amazonaws.com/<pool-id>`
- `COGNITO_CLIENT_ID` for Buyer/Seller
- `COGNITO_ADMIN_CLIENT_ID` for Admin
- `COGNITO_JWKS_URI=https://cognito-idp.ap-south-1.amazonaws.com/<pool-id>/.well-known/jwks.json`

Do not use `.env.example` placeholder values. Do not commit tokens or client secrets.

## Manual verification steps

1. Start Compose services and run `pnpm db:migrate`.
2. Start the API with `AUTH_MODE=local`.
3. `GET /api/v1/me` without a token returns 401 problem+json.
4. `GET /health/live` and `GET /api/v1/app-config` remain public.
5. After a dedicated test User Pool exists, switch to `AUTH_MODE=cognito` and repeat JWT checks with a real access token. Do not use a production pool.
