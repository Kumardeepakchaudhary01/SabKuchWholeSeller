# Project Progress Tracker

**Updated:** 24 December 2026  
**Current milestone:** M0 COMPLETED; M1 COMPLETED; M2 COMPLETED; M3 COMPLETED; M4 COMPLETED; M5 COMPLETED; M6 COMPLETED for local acceptance after architecture correction; M7 COMPLETED for local native acceptance; M8 COMPLETED for local secure-upload and Seller onboarding acceptance. Live Cognito is not verified. Production readiness is not claimed.

This tracker records actual repository status. A design statement or unchecked gate is not implementation evidence. Production readiness and live launch gates are not complete.

## Milestone summary

| Milestone | Name | Status | Evidence |
|---|---|---|---|
| M0 | Scope lock and decision log | COMPLETED | Decision log, ADR-M0-001, reconciled LLD/specs/contracts, and post-application validation of M0-08 |
| M1 | Repository, CI and local developer platform | COMPLETED | Monorepo, pnpm lockfile, Compose, NestJS health/config/logging, TypeORM migrations, CI workflow |
| M2 | TypeORM migrations, DB roles, domain-kernel Money/IDs, platform tables | COMPLETED | Domain kernel, pool/shutdown config, migration `PlatformFoundation1730000000002`, and local test evidence |
| M3 | API contracts, errors, idempotency, audit and outbox foundation | COMPLETED | Problem+json, success envelope, idempotency, audit writer, outbox dispatcher, migration `ApiFoundation1730000000003`, and local test evidence below |
| M4 | Security foundation and identity | COMPLETED | Cognito/local JWT verification, principal mapping, RBAC guards, session revocation, identity migration `IdentityFoundation1730000000004`, and local test evidence below |
| M5 | Admin Backend-for-Frontend | COMPLETED | Private NestJS Admin API boundary, Admin identity guard, permission-aware navigation, supported overview read model, and local test evidence below |
| M6 | Buyer/Seller profiles and PostgreSQL RLS | COMPLETED | Buyer/Seller profile tables, principal mapping, transaction-local tenant context, FORCE RLS, read-only profile GET, role-grant provisioning, and local PostgreSQL isolation evidence below |
| M7 | Design tokens, Admin/mobile shells and native Android host | COMPLETED | Local M7 acceptance evidence in `docs/milestones/M7_NATIVE_DEVICE_ACCEPTANCE_REPORT.md`. Uncommitted. |
| M8 | Secure uploads and Seller onboarding backend | COMPLETED | ADR-M8-001, ADR-M8-002, ADR-M8-003, migrations `SellerOnboardingDocuments1730000000007` and `DocumentEvidenceSupersession1730000000009`, local adapters, Admin review APIs, Seller blocking authorization, and `docs/milestones/M8_SECURE_UPLOADS_SELLER_ONBOARDING_REPORT.md` |
| M9–M22 | Later catalogue, commerce, finance, fulfilment and hardening | NOT STARTED | — |

## M0 — Scope lock and decision log

**Status:** COMPLETED for the Phase 0 documentation and technical-reconciliation exit criteria. Live launch remains blocked by pending business, legal, tax and provider gates.

## M1 — Repository, CI and local developer platform

**Status:** COMPLETED for the Phase 1 / M1 platform slice.

Last recorded local checks remain: format, lint, typecheck, build, unit, migration, role integration, health e2e and secret scan passed during M1.

### M1 remaining issues

- Workspace is not a git repository; remote CI has not run.
- Non-production deploy remains fail-closed until AWS role/account configuration exists.
- OpenTelemetry traces/metrics and CloudWatch alarms are not wired.
- Live commerce flags remain false.

## M2 — Database, migrations and domain kernel

**Status:** COMPLETED for the M2 acceptance criteria that can be evidenced locally.

Implemented TypeORM pooling, `synchronize: false`, domain-kernel Money/IDs/errors/events, and the first platform/audit tables.

## M3 — API contracts, errors, idempotency, audit and outbox foundation

**Status:** COMPLETED for the M3 local acceptance criteria. This does not mark production readiness or live launch gates complete.

### M3 tasks implemented and verified

- [x] Consistent request and response validation
- [x] Canonical success envelope `{ data, meta.requestId, meta.serverTime }`
- [x] RFC 7807 `application/problem+json` errors with `code`, `errorClass`, `detail`, `retryable`, `fieldErrors`, `requestId`, `correlationId` and `traceId`
- [x] Internal exceptions and sensitive information kept out of public error bodies
- [x] Starter OpenAPI updated for envelopes; full commerce API coverage not claimed
- [x] Canonical `Idempotency-Key` format: UUIDv4 or UUIDv7, maximum 64 characters
- [x] Request fingerprinting and same-key/same-hash replay
- [x] Same-key/different-hash conflict handling
- [x] Concurrent duplicate request handling
- [x] In-progress, completed, failed and unknown idempotency states
- [x] Provisional IDEM-01 retention recorded as 7 days; no new retention period invented
- [x] Reusable append-only audit writer to `audit.audit_event`
- [x] Audit actor, action, resource, timestamp, request and correlation context
- [x] Sensitive audit payloads rejected
- [x] Transactional outbox recording on `platform.outbox_event`
- [x] Dispatcher claim/lease, retry and failure handling
- [x] Idempotent consumer design with `platform.consumer_inbox`
- [x] Canonical event envelope used for recorded/dispatched events
- [x] Outbox rows not published before the owning transaction commits
- [x] Migration `ApiFoundation1730000000003`
- [x] Local quality gates listed below

### M3 items deferred or not implemented

- [ ] SQS adapter — NOT IMPLEMENTED
- [ ] Dedicated outbox worker process — NOT IMPLEMENTED
- [ ] Identity, sessions and authenticated principal scope — NOT IMPLEMENTED
- [ ] Provider webhook inbox — NOT IMPLEMENTED
- [ ] Full OpenAPI commerce route coverage (P-18) — DEFERRED
- [ ] Monthly partitioning of outbox/audit tables — DEFERRED
- [ ] Remote CI execution — NOT IMPLEMENTED
- [ ] Production readiness and live launch gates — NOT COMPLETE

### M3 validation performed

Actual local results from the M3 completion run:

- `pnpm format` / `pnpm format:check`: passed
- `pnpm lint`: passed
- `pnpm typecheck`: passed
- `pnpm build`: passed
- `pnpm test:unit`: domain-kernel 8 passed; backend 16 passed; observability 1 passed
- `pnpm test:migrations`: 1 passed, including empty apply, rollback of M3, and re-apply
- `pnpm test:integration`: 14 passed, including problem+json, validation, idempotency replay/mismatch/concurrency, audit append-only, outbox rollback, dispatcher retry and duplicate consumer delivery
- `pnpm test:e2e`: 5 passed, including health probes and `/api/v1/app-config` envelope plus 404 problem+json
- `pnpm secret:scan`: passed

### M3 known limitations

- SQS adapter and dedicated worker are not wired; the local dispatcher uses an in-process publisher.
- Identity is not implemented; mutating foundation requests currently scope idempotency to `unauthenticated`.
- Provider webhook inbox is not implemented.
- IDEM-01 retention remains provisional at 7 days.
- Remote CI has not run because the workspace is not a git repository.
- Live flags remain false.
- LLD §9.8 uses `API.IDEMPOTENCY_KEY_REUSED` while §19.5 lists `IDEMPOTENCY.KEY_REUSED_WITH_DIFFERENT_REQUEST`. Implementation uses the §9.8 code. Canonical LLD was not changed.

## M4 — Security foundation and identity

**Status:** COMPLETED for the M4 local acceptance criteria. This does not mark live Cognito verification, production readiness or live launch gates complete.

### M4 tasks implemented and verified

- [x] Access-token JWT verification with JWKS, issuer, expiry, `token_use`, client ID and RS256
- [x] ID tokens rejected on protected APIs
- [x] Internal principal mapping by unique Cognito `sub`
- [x] Missing mapping, suspended and disabled principals fail closed
- [x] Database role grants and permission catalogue
- [x] Guard chain for authentication, session, active role, permission and object-scope foundation
- [x] Admin identity kept separate; no public Admin registration
- [x] Session logout/revocation without storing raw tokens
- [x] Security events written through the M3 audit writer
- [x] `GET /api/v1/me`, `POST /api/v1/auth/logout`, `POST /api/v1/session/active-role`
- [x] Migration `IdentityFoundation1730000000004`
- [x] Local quality gates listed below

### M4 validation performed

- `pnpm format` / `pnpm format:check`: passed
- `pnpm lint`: passed
- `pnpm typecheck`: passed
- `pnpm build`: passed
- `pnpm test:unit`: domain-kernel 8 passed; backend 22 passed; observability 1 passed
- `pnpm test:migrations`: 1 passed
- `pnpm test:integration`: 23 passed
- `pnpm test:e2e`: 6 passed
- `pnpm secret:scan`: passed

### M4 items deferred or not implemented

- [ ] Live Cognito User Pool verification — NOT VERIFIED
- [ ] OTP, refresh rotation and reuse detection — DEFERRED
- [ ] Next.js Admin cookie BFF, CSRF and MFA/step-up — DEFERRED
- [ ] App attestation — DEFERRED
- [x] PostgreSQL RLS and Buyer/Seller profile tenant isolation — delivered in M6
- [ ] Buyer/Seller onboarding workflows — DEFERRED
- [ ] Production readiness and live launch gates — NOT COMPLETE

## M5 — Admin Backend-for-Frontend

**Status:** COMPLETED for the M5 local acceptance criteria. This does not mark live Cognito verification, Next.js Admin BFF completion, production readiness or live launch gates complete.

### M5 tasks implemented and verified

- [x] Private NestJS Admin API module on the existing modular monolith
- [x] Reuse of M4 JWT, session, principal and permission infrastructure
- [x] Independent Admin identity verification; Buyer/Seller tokens rejected
- [x] `@AdminOnly()` guard and permission enforcement on overview
- [x] `GET /api/v1/admin/me`, `GET /api/v1/admin/navigation`, `GET /api/v1/admin/overview`
- [x] Permission-aware canonical ADMIN-01 navigation without invented permission codes
- [x] Overview read model limited to identity counts and feature flags
- [x] Success envelope, problem+json errors, request/correlation/trace propagation
- [x] Admin read audit events without token leakage
- [x] Admin pagination/query validation foundation
- [x] Local quality gates listed below

### M5 validation performed

- `pnpm format` / `pnpm format:check`: passed
- `pnpm lint`: passed
- `pnpm typecheck`: passed
- `pnpm build`: passed
- `pnpm test:unit`: domain-kernel 8 passed; backend 25 passed; observability 1 passed
- `pnpm test:migrations`: 1 passed
- `pnpm test:integration`: 32 passed
- `pnpm test:e2e`: 7 passed
- `pnpm secret:scan`: passed

### M5 items deferred or not implemented

- [ ] Next.js Admin portal, cookie session, CSRF and private BFF-to-API authentication — DEFERRED
- [ ] Live Cognito User Pool verification — NOT VERIFIED
- [ ] Admin MFA/step-up — DEFERRED
- [ ] Buyer/Seller/catalogue/order/finance/support/report/risk Admin workflows — DEFERRED
- [ ] Catalogue, call/support and report permission codes missing from the M4 catalogue — PENDING
- [ ] AUTH-05 Admin sub-role matrix — PENDING
- [ ] Production WAF/API Gateway and private Admin ingress — NOT DEPLOYED
- [ ] Production readiness and live launch gates — NOT COMPLETE

## M6 — Buyer/Seller profiles and PostgreSQL RLS

**Status:** COMPLETED for the M6 local acceptance criteria. This does not mark production readiness or live launch gates complete.

### M6 tasks implemented and verified

- [x] Buyer profile foundation on `buyer.buyer_profile`
- [x] Seller profile foundation on `seller.seller_profile` and append-only status history
- [x] Reuse of M4 `identity.user_profile` and principal mapping
- [x] One Buyer profile and one Seller profile per user
- [x] Approved Seller grant required for Seller profile APIs
- [x] Canonical `GET/PATCH /api/v1/buyers/me` and `GET/PATCH /api/v1/sellers/me`
- [x] Transaction-local tenant context through the existing Unit of Work
- [x] FORCE RLS, non-owner runtime roles and no `BYPASSRLS`
- [x] Buyer, Seller, cross-role, pooling and concurrency isolation tests on real PostgreSQL
- [x] Profile create/update audit events
- [x] Migration `ProfileRlsFoundation1730000000005`
- [x] Local quality gates listed below

### M6 validation performed

- `pnpm format` / `pnpm format:check`: passed
- `pnpm lint`: passed
- `pnpm typecheck`: passed
- `pnpm build`: passed
- `pnpm test:unit`: domain-kernel 8 passed; backend 31 passed; observability 1 passed
- `pnpm test:migrations`: 1 passed
- `pnpm test:integration`: 44 passed
- `pnpm test:e2e`: 8 passed
- `pnpm secret:scan`: passed

### M6 items deferred or not implemented

- [ ] Seller onboarding, documents, GST/PAN/FSSAI and bank verification — DEFERRED
- [ ] Buyer addresses and business profiles — DEFERRED
- [ ] Admin Buyer/Seller management workflows — DEFERRED
- [ ] Catalogue, inventory, orders, payments and later commerce slices — DEFERRED
- [ ] Live Cognito User Pool verification — NOT VERIFIED
- [ ] Production readiness and live launch gates — NOT COMPLETE

### M6 architecture correction

**Status:** COMPLETED for the M6 architecture and security review. Historical M6 report `docs/milestones/M6_BUYER_SELLER_PROFILES_RLS_REPORT.md` is unchanged. Correction evidence is in `docs/milestones/M6_ARCHITECTURE_CORRECTION_REPORT.md`.

- [x] `GET /buyers/me` and `GET /sellers/me` are read-only
- [x] Buyer/Seller profiles provisioned in the authorized role-grant transaction
- [x] Missing profile returns `PROFILE.NOT_PROVISIONED`
- [x] Ordinary PATCH cannot change Buyer status or Seller lifecycle
- [x] Worker profile-table privileges revoked
- [x] Runtime history/audit UPDATE and DELETE denied on PostgreSQL
- [x] Migration `ProfileProvisioningCorrection1730000000006`

Correction validation: `pnpm format` / `format:check` / `lint` / `typecheck` / `build` passed; `pnpm test:unit` domain-kernel 8, backend 34, observability 1; `pnpm test:migrations` 1 passed; `pnpm test:integration` 48 passed; `pnpm test:e2e` 8 passed; `pnpm secret:scan` passed.

## M7 — Design tokens, UI shells and native Android host

**Status:** COMPLETED for local M7 acceptance. Evidence remains in `docs/milestones/M7_NATIVE_DEVICE_ACCEPTANCE_REPORT.md`. This tracker update does not rewrite that report.

## M8 — Secure uploads and Seller onboarding backend

**Status:** COMPLETED for the M8 local acceptance criteria. This does not mark production readiness or live launch gates complete.

### M8 tasks implemented and verified

- [x] ADR-M8-001 records conflicts, pending-Seller exception, schema ownership, adapters and pending AUTH-05/AUTH-06/DEC-05/PRV-07/PRIV-01/PAYOUT-03
- [x] ADR-M8-002 records non-destructive document supersession for failed or rejected onboarding evidence
- [x] ADR-M8-003 records Seller blocking authorization, session role clearing, and pending AUTH-14 unblock
- [x] Private upload sessions, quarantine/clean separation, checksum/MIME/magic-byte validation
- [x] Local memory/LocalStack storage, local KMS envelope encryption and fixture scanner
- [x] Seller onboarding capture with masked PAN/GSTIN/bank responses
- [x] Stored lifecycle DRAFT through BLOCKED using LLD §3.3 names
- [x] Admin review, correction, reject, block and short-lived CLEAN document view URLs
- [x] FORCE RLS, audit and outbox on onboarding/document tables
- [x] Same-category CLEAN replacement supersedes failed or rejected history without deleting the original object
- [x] Blocked Sellers lose operational Seller access even if the historical grant remains APPROVED
- [x] Production flags remain disabled

### M8 validation performed

- `pnpm format:check`: passed
- `pnpm lint`: passed
- `pnpm typecheck`: passed
- `pnpm test:unit`: design-tokens 7, domain-kernel 8, observability 1, backend 53, mobile 20, admin-web 9
- `pnpm test:migrations`: 1 passed
- `pnpm test:integration`: 56 passed
- `pnpm test:e2e`: 9 passed
- `pnpm test`: passed
- `pnpm secret:scan`: passed

### M8 items deferred or not implemented

- [ ] Live GST/PAN/FSSAI/bank verification — DEFERRED
- [ ] Production S3, KMS and malware scanner — DEFERRED
- [ ] Catalogue, listings, inventory and search — DEFERRED
- [ ] Mobile onboarding UI and Admin review UI — DEFERRED
- [ ] AUTH-05, AUTH-06, AUTH-14, DEC-05, PRV-07, PRIV-01, PAYOUT-03 — PENDING
- [ ] Production readiness and live launch gates — NOT COMPLETE

## Next allowed work

M9 may start only when explicitly requested. M8 work must not enable live financial flags, live document review, payouts or invented pending DEC/tax/provider facts. Production readiness and live launch gates remain incomplete.
