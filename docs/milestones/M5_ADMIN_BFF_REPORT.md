# M5 — Admin Backend-for-Frontend Report

**Date:** 23 December 2026  
**Status:** COMPLETED for local M5 acceptance criteria. Live Cognito, Next.js cookie BFF, private ingress and production WAF are not verified. Production readiness is not claimed.

## Implementation status

M5 established a private NestJS Admin API boundary on the M4 authentication and authorization foundation. It did not implement Admin business workflows, the Next.js Admin portal, or live infrastructure controls.

## Architecture

Canonical LLD path:

Admin browser → Next.js BFF → private NestJS Admin APIs → M4 authentication → M4 Admin authorization → application modules → PostgreSQL

M5 implemented the NestJS side of that path in `services/backend/src/modules/admin-bff/`. `apps/admin-web` does not exist. The Next.js cookie BFF remains deferred. See ADR-M5-001.

The BFF module is a thin orchestration layer. Controllers validate input and dispatch use cases. Identity counts and feature flags are read through existing repositories and services. Business rules stay in domain modules.

## Request flow

1. Request ID, correlation ID and trace ID middleware run.
2. `JwtAuthGuard` verifies the M4 access token.
3. `SessionGuard` requires an active application session.
4. `AdminIdentityGuard` requires `@AdminOnly()`, `identity_kind=ADMIN` and an `ADMIN` grant.
5. `PermissionGuard` enforces declared permissions.
6. DTO validation rejects unknown or malformed query parameters.
7. The use case shapes a dedicated response DTO and, for Admin reads, writes an audit event.
8. Success responses use `{ data, meta.requestId, meta.serverTime }`. Errors use RFC 7807 problem+json.

## Authentication integration

M5 reuses M4 JWT verification, JWKS handling, principal mapping by Cognito `sub`, Admin identity status and session binding. There is no second token verifier.

Rejected on Admin routes:

- missing, expired, forged or ID tokens
- unmapped Cognito subjects
- Buyer or Seller tokens
- suspended or disabled Admin identities
- Admin principals without an `ADMIN` grant
- revoked sessions after logout

Local/test uses `AUTH_MODE=local` and signed test tokens. Staging/production still require `AUTH_MODE=cognito`. Live Cognito issuance is not verified.

## Authorization model

- Deny by default.
- Client-supplied roles, Admin IDs and Cognito custom attributes are ignored.
- `GET /admin/me` and `GET /admin/navigation` require an authenticated Admin identity.
- `GET /admin/overview` requires `admin.dashboard.read`.
- Hidden navigation is not authorization.
- AUTH-05 Admin sub-roles remain pending. Current tests use the M4 `ADMIN` role and temporarily remove a permission grant to prove fail-closed behaviour.

## Implemented endpoints

| Method | Path | Auth | Permission |
|---|---|---|---|
| GET | `/api/v1/admin/me` | Admin access token + session | Admin identity |
| GET | `/api/v1/admin/navigation` | Admin access token + session | Admin identity; items filtered by grants |
| GET | `/api/v1/admin/overview` | Admin access token + session | `admin.dashboard.read` |

## DTOs and response contracts

- `GET /admin/me` returns `userId`, `identityKind`, `status`, Admin permission codes and `roleVersion`. It does not return Cognito subject, phone, email or tokens.
- `GET /admin/navigation` returns only permitted `{ id, label }` items.
- `GET /admin/overview` returns identity counts, feature-flag key/enabled pairs and deferred metric reasons. It does not return fabricated commerce or finance numbers.
- Unknown query parameters on `/admin/me` and `/admin/navigation` return 400.
- OpenAPI starter now includes these three Admin routes and success schemas.

## Admin navigation and capability integration

Canonical ADMIN-01 labels:

1. Overview → `admin.dashboard.read`
2. Buyers → `admin.buyer.manage`
3. Sellers & Verification → `admin.seller.review`
4. Products & Catalogue → deferred; no M4 permission code
5. Orders & Fulfilment → `admin.order.manage`
6. Finance → `admin.finance.read`
7. Calls & Support → deferred; no M4 permission code
8. Reports & Analytics → deferred; no M4 permission code
9. Risk, Access & Settings → `admin.access.manage`

The M5 task brief listed ten labels, including separate Risk and Access & Settings. Canonical ADMIN-01 / CONF-08 uses nine labels. LLD §4.8 capability names such as `catalogue.moderate` are not in the M4 catalogue and were not invented.

## Dashboard read models

Implemented from current authoritative data:

- Admin principal count
- Active Admin principal count
- Mobile principal count
- Feature-flag key and enabled state

Deferred, not zero-filled:

- Buyer count, Seller count, pending Seller verification
- Order status distribution
- GMV, payment collection, Seller payable, Seller payout, platform margin

These financial concepts remain separate and unimplemented.

## Security controls

- M4 JWT/session/Admin identity/permission guards
- `@AdminOnly()` on the Admin controller
- Input validation and mass-assignment rejection for unexpected query fields
- Admin page-size default 50 / maximum 200, cursor format check, empty sort allow-list on current overview
- CORS remains closed; arbitrary browser origins do not receive `Access-Control-Allow-Origin`
- Problem+json errors without stack traces, SQL or token details
- No Admin tokens in `localStorage` as a default; Next.js cookie/CSRF contract documented as deferred

WAF, API Gateway, private Admin ingress and workload mTLS are documented LLD controls. They are not deployed in this workspace and are not claimed as active.

## Browser session model

Intended LLD model, not implemented in M5:

- Next.js BFF stores identity-provider tokens server-side
- Browser cookie is `Secure`, `HttpOnly`, `SameSite=Lax` or stricter
- CSRF/origin checks on cookie-authenticated state changes
- No access or refresh tokens in `localStorage`, URLs, browser logs or analytics
- Logout revokes the application session; an already-issued JWT remains cryptographically valid until expiry but is rejected by session checks
- Session expiry follows M4 token/session rules

Until the Next.js BFF exists, Admin API clients used for local verification send a Bearer access token. That local pattern is not the production browser model.

## Audit integration

Admin reads write M3 audit events:

- `admin.identity.view`
- `admin.navigation.view`
- `admin.dashboard.view`

Each event preserves actor ID, Admin role, action, target, request ID, correlation ID, trace ID, timestamp and outcome. Tokens and authorization headers are not written. GET requests are not idempotency-keyed. Future Admin mutations must reuse the M3 idempotency contract in the owning application service.

## Pagination conventions

Reusable `parseAdminListQuery` enforces:

- default page size 50
- maximum page size 200
- cursor format `^[A-Za-z0-9_-]{8,128}$`
- allow-listed sort fields only

No second pagination convention was added. Current M5 endpoints are not list queues; overview accepts the shared query contract so later Admin lists can reuse it.

## Database changes

None. M5 reuses the M4 identity schema and M2/M3 platform tables. `countProfiles` and feature-flag `listAll` are repository reads, not schema changes.

## Test results

Local run on 23 December 2026:

- `pnpm format` / `pnpm format:check`: passed
- `pnpm lint`: passed
- `pnpm typecheck`: passed
- `pnpm build`: passed
- `pnpm test:unit`: domain-kernel 8 passed; backend 25 passed; observability 1 passed
- `pnpm test:migrations`: 1 passed
- `pnpm test:integration`: 32 passed
- `pnpm test:e2e`: 7 passed, including `GET /api/v1/admin/me` 401 without a token
- `pnpm secret:scan`: passed
- Failed tests: none
- Skipped tests: none

M5 integration coverage includes valid Admin access, missing/expired/forged/ID tokens, missing principal mapping, Buyer/Seller rejection, suspended and disabled Admin identities, revoked session, permission removal, Admin without grant, query validation, mass assignment, audit correlation and closed CORS.

## Files created

- `services/backend/src/modules/admin-bff/admin-bff.module.ts`
- `services/backend/src/modules/admin-bff/application/admin-bff.use-cases.ts`
- `services/backend/src/modules/admin-bff/application/admin-query.ts`
- `services/backend/src/modules/admin-bff/application/admin-query.spec.ts`
- `services/backend/src/modules/admin-bff/application/admin-navigation.spec.ts`
- `services/backend/src/modules/admin-bff/domain/admin-navigation.ts`
- `services/backend/src/modules/admin-bff/presentation/admin-bff.controller.ts`
- `services/backend/src/modules/admin-bff/presentation/admin-query.dto.ts`
- `services/backend/src/modules/identity/presentation/admin-identity.guard.ts`
- `services/backend/src/test/integration/admin-bff.integration.spec.ts`
- `docs/decisions/ADR-M5-001-admin-bff.md`
- `docs/milestones/M5_ADMIN_BFF_REPORT.md`

## Files modified

- `services/backend/src/app.module.ts`
- `services/backend/src/modules/identity/identity.module.ts`
- `services/backend/src/modules/identity/presentation/auth.decorators.ts`
- `services/backend/src/modules/identity/domain/identity.ports.ts`
- `services/backend/src/infrastructure/database/repositories/typeorm-identity.repository.ts`
- `services/backend/src/modules/platform/domain/platform.ports.ts`
- `services/backend/src/modules/platform/application/feature-flag.service.ts`
- `services/backend/src/modules/platform/application/feature-flag.service.spec.ts`
- `services/backend/src/infrastructure/database/repositories/typeorm-feature-flag.repository.ts`
- `apps/api/test/api-contract.e2e-spec.ts`
- `contracts/openapi.yaml`
- `docs/PROJECT_PROGRESS_TRACKER.md`
- `docs/DECISION_LOG.md`
- `docs/IMPLEMENTATION_ROADMAP.md`
- `docs/API_CONTRACT_GUIDE.md`

## Deferred functionality

- Next.js Admin portal and cookie BFF
- CSRF, server-side token storage and private workload authentication
- Buyer/Seller management, Seller verification, catalogue moderation
- Orders, payments, refunds, payables, payouts, OBD, calls, reports and risk workflows
- Full Admin dashboard UI
- Admin MFA/step-up
- Production WAF/API Gateway
- AUTH-05 Admin sub-role matrix
- Missing §4.8 permission codes for catalogue, calls/support and reports
- Live Cognito verification

## Known limitations

- Local tests use mocked JWKS and signed test tokens.
- Direct local HTTP calls to Admin APIs are possible; LLD private ingress is not deployed.
- Current `ADMIN` role still holds the full M4 Admin permission set.
- Overview is not a commerce dashboard.
- Application rate limits beyond documented edge controls remain deferred.

## Frontend integration requirements

When `apps/admin-web` is built:

- Call the NestJS Admin APIs only from the Next.js BFF
- Configure the API base URL per environment
- Send Bearer Admin access tokens from the BFF, plus request/correlation IDs
- Consume `{ data, meta }` and RFC 7807 errors
- Render navigation from `GET /admin/navigation`
- Treat 401 as session expiry/re-auth and 403 as authorization failure
- Implement logout against `POST /api/v1/auth/logout` through the BFF
- Use Admin pagination default 50 / max 200 when list screens exist
- Do not store tokens in `localStorage`
- Restrict CORS to the exact Admin web origin if any browser call is ever allowed; LLD still forbids direct browser-to-Admin-API calls

## Production-readiness gaps

- Live Cognito User Pool and Admin app client are not verified
- Next.js BFF, CSRF and private ingress are not implemented
- WAF/API Gateway are not deployed
- MFA/step-up is not implemented
- Admin sub-roles and remaining §4.8 permissions are pending
- Remote CI has not been evidenced as a production release gate
- Live commerce flags remain false
