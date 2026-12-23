# M6 — Buyer/Seller Profiles and PostgreSQL Row-Level Security Report

**Date:** 23 December 2026
**Status:** COMPLETED for local M6 acceptance criteria. Production readiness is not claimed.

## Implementation status

M6 established Buyer and Seller business profiles on the M4 identity foundation and enforced tenant isolation with PostgreSQL RLS. It did not implement onboarding, catalogue, orders, payments, Admin profile-management workflows or Buyer/Seller frontends.

## Profile architecture

Canonical relationship:

Cognito identity → internal `identity.user_profile` principal → Buyer and/or Seller business profile.

M6 reuses `identity.user_profile`. It does not create a second identity table. LLD §18.1 allows one Buyer profile and one Seller profile per user at launch. Both profile tables enforce unique `user_id`.

Admin identity remains separate. Admin tokens cannot call Buyer or Seller profile routes.

## Principal mapping

Profile ownership is derived from the verified M4 principal. Client-supplied `userId`, `buyerId`, `sellerId` and tenant headers are rejected or ignored. Profile repositories require an active Unit of Work transaction and do not fall back to an unscoped connection.

Seller profile APIs keep the M4 fail-closed rule: only an approved Seller grant can select the Seller role or call `/sellers/me`. An authenticated but unapproved Seller cannot read protected Seller data.

## Buyer schema

Table: `buyer.buyer_profile`

| Column | Notes |
|---|---|
| `buyer_id` | UUIDv7 primary key |
| `user_id` | Unique FK to `identity.user_profile` |
| `display_name` | Optional display/contact name |
| `profile_status` | `INCOMPLETE`, `ACTIVE`, `SUSPENDED` |
| `business_profile_complete` | Boolean, default false |
| `version` | Optimistic concurrency |
| `created_at`, `updated_at` | `timestamptz` |

Buyer statuses are an M6 engineering foundation. The LLD requires a profile status but does not enumerate Buyer values. Address, payment and tax fields are not collected.

## Seller schema

Table: `seller.seller_profile`

| Column | Notes |
|---|---|
| `seller_id` | UUIDv7 primary key |
| `user_id` | Unique FK to `identity.user_profile` |
| `display_name` | Optional display name |
| `entity_type` | Optional entity type |
| `lifecycle_state` | LLD Seller lifecycle values |
| `version` | Optimistic concurrency |
| `created_at`, `updated_at` | `timestamptz` |

Table: `seller.seller_status_history` is append-only and records prior/new state, actor, reason and timestamp.

Legal name, GST, PAN, FSSAI, documents and bank data are omitted from M6. New Seller profiles start in `DRAFT`. Authentication status, principal status, Seller grant approval and Seller lifecycle remain separate.

## RLS policy design

Migration `ProfileRlsFoundation1730000000005` enables and forces RLS on:

- `buyer.buyer_profile`
- `seller.seller_profile`
- `seller.seller_status_history`

Profile policies require `app.user_id` and match `user_id`. If `app.buyer_id` or `app.seller_id` is set, the tenant column must also match. This resolves the `/me` lookup before the tenant ID is known, then tightens scope after the owned profile is resolved.

History policy requires `app.seller_id`. Missing context returns no rows. `WITH CHECK` rejects inserts or updates that would assign another tenant's ownership. Ownership columns are also immutable by trigger.

The LLD Seller example uses `app.seller_id` only. Profile tables additionally use `app.user_id` because `/buyers/me` and `/sellers/me` must resolve the profile from the principal. See ADR-M6-001.

## Tenant context implementation

`TypeOrmUnitOfWork.setTenantContext()` sets:

- `app.user_id`
- `app.actor_ref`
- `app.buyer_id`
- `app.seller_id`

Each call uses `set_config(name, value, true)` so the setting is transaction-local. Context is derived only from the verified principal and the owned profile.

## Transaction handling

Profile reads and writes run inside the existing TypeORM Unit of Work. Nested calls reuse the same query runner. Repositories throw if no transaction is active. Audit writes join the same transaction.

## Connection pooling safety

Transaction-local settings are cleared by commit and rollback. Tests used a `max: 1` pool to force connection reuse:

- Tenant A transaction committed
- reused connection without context saw zero Buyer rows
- Tenant B transaction saw only Buyer B
- rollback cleared `app.buyer_id`

Concurrent transactions for Buyer A and Buyer B remained isolated.

## Database runtime roles

Verified locally:

- `sabkuch_api` is the API runtime role
- `sabkuch_api` and `sabkuch_worker` are not superuser and do not have `BYPASSRLS`
- profile tables are owned by `sabkuch_migrator`
- API grants are `SELECT`, `INSERT`, `UPDATE` on profiles and `SELECT`, `INSERT` on history
- `DELETE` is revoked from runtime roles
- worker has `SELECT` only

## FORCE RLS behavior

`FORCE ROW LEVEL SECURITY` is applied. The migrator owner also saw zero Buyer rows without tenant context. Superuser bypass was not used by the application runtime.

## Admin privileged access model

Admin has no blanket RLS bypass and no Admin profile-management API in M6. Admin tokens are rejected on `/buyers/me` and `/sellers/me`. Future Admin Seller access must set a specific verified `seller_id` after RBAC, as required by LLD §8.12.

## Migration details

`ProfileRlsFoundation1730000000005`:

- creates Buyer/Seller profile tables and Seller status history
- adds unique, check, FK and ownership-immutability constraints
- grants least-privilege runtime access
- enables FORCE RLS and creates isolation policies
- asserts runtime roles and FORCE RLS flags

The migration is reversible. `synchronize` remains false.

## API endpoints

Canonical routes implemented:

- `GET /api/v1/buyers/me`
- `PATCH /api/v1/buyers/me`
- `GET /api/v1/sellers/me`
- `PATCH /api/v1/sellers/me`

The task brief aliases `/buyer/me/profile` and `/seller/me/profile` were not published. First authorized `GET` creates the caller's missing profile because the LLD has no profile-create route. `PATCH` requires `Idempotency-Key` and `version`. Responses use dedicated DTOs and the M3 envelope.

## Audit integration

M3 `AuditWriter` records:

- `buyer.profile.created`
- `buyer.profile.updated`
- `seller.profile.created`
- `seller.profile.updated`

Events include actor, tenant/profile ID, request ID, correlation ID and trace ID. Tokens and sensitive KYC fields are not logged.

## Security tests

Real PostgreSQL tests covered:

- runtime role is `sabkuch_api`, not superuser, not `BYPASSRLS`, not table owner
- FORCE RLS, including migrator owner without context
- missing and invalid tenant context
- Buyer and Seller read/update/insert/delete isolation
- ownership reassignment denial
- cross-role table denial
- pooled reuse, commit, rollback and concurrent transactions
- worker reads without tenant context
- API ownership, unapproved Seller denial, suspended/disabled principals, client ID rejection and audit writes

## Test results

Commands and results from 23 December 2026:

- `pnpm format` / `pnpm format:check`: passed
- `pnpm lint`: passed
- `pnpm typecheck`: passed
- `pnpm build`: passed
- `pnpm test:unit`: domain-kernel 8 passed; backend 31 passed; observability 1 passed
- `pnpm test:migrations`: 1 passed
- `pnpm test:integration`: 44 passed
- `pnpm test:e2e`: 8 passed
- `pnpm secret:scan`: passed

Failed tests: none in the final run.
Skipped tests: none.

## Files created

- `services/backend/src/infrastructure/database/migrations/1730000000005-ProfileRlsFoundation.ts`
- `services/backend/src/infrastructure/database/entities/buyer-profile.entity.ts`
- `services/backend/src/infrastructure/database/entities/seller-profile.entity.ts`
- `services/backend/src/infrastructure/database/repositories/typeorm-buyer-profile.repository.ts`
- `services/backend/src/infrastructure/database/repositories/typeorm-seller-profile.repository.ts`
- `services/backend/src/modules/buyer/**`
- `services/backend/src/modules/seller/**`
- `services/backend/src/test/integration/profile-rls.integration.spec.ts`
- `services/backend/src/test/integration/profile-api.integration.spec.ts`
- `docs/decisions/ADR-M6-001-buyer-seller-profiles-rls.md`
- `docs/milestones/M6_BUYER_SELLER_PROFILES_RLS_REPORT.md`

## Files modified

- `services/backend/src/app.module.ts`
- `services/backend/src/infrastructure/database/typeorm-options.ts`
- `services/backend/src/infrastructure/database/typeorm-unit-of-work.ts`
- `services/backend/src/infrastructure/database/unit-of-work.ts`
- `services/backend/src/infrastructure/database/entities/index.ts`
- `services/backend/src/test/integration/migrations.migration.spec.ts`
- `services/backend/src/test/integration/database-roles.integration.spec.ts`
- `apps/api/test/api-contract.e2e-spec.ts`
- `contracts/openapi.yaml`
- `docs/PROJECT_PROGRESS_TRACKER.md`
- `docs/DECISION_LOG.md`
- `docs/IMPLEMENTATION_ROADMAP.md`
- `docs/DATABASE_DESIGN_GUIDE.md`
- `docs/API_CONTRACT_GUIDE.md`

## Deferred functionality

- Seller onboarding, document verification, GST/PAN/FSSAI and bank workflows
- Buyer addresses and business profiles
- Seller legal name storage
- Catalogue, inventory, cart, orders, payments, refunds, payouts and OBD
- Admin Buyer/Seller management workflows
- Buyer/Seller React Native screens and Next.js Admin portal
- Unapproved Seller self-service onboarding APIs

## Known limitations

- Buyer profile statuses are an engineering foundation, not an approved legal taxonomy.
- First `GET` creates a missing own profile.
- Cross-schema FKs from profile tables to `identity.user_profile` are a documented exception.
- Local tests used `AUTH_MODE=local`. Live Cognito is not verified.
- RDS Proxy, production TLS and WAF are not deployed.
- Representative query plans used `buyer_profile_user_id_idx`; production-scale performance is not claimed.

## Production-readiness gaps

M6 is complete for local acceptance only. Live Cognito, production database roles/secrets, private networking, WAF, backup/restore evidence and later marketplace workflows remain incomplete. Production readiness is not claimed.
