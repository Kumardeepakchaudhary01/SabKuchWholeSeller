# M6 Architecture Correction, Security Review and Finalization

**Date:** 23 December 2026  
**Status:** COMPLETED for the M6 architecture and security review. Production readiness is not claimed.  
**Historical M6 report:** `docs/milestones/M6_BUYER_SELLER_PROFILES_RLS_REPORT.md` is unchanged.

## 1. Original GET-side-effect problem

The original M6 implementation created a missing Buyer or Seller profile on the first authorized `GET /api/v1/buyers/me` or `GET /api/v1/sellers/me`. That made HTTP GET unsafe: a read request inserted profile rows and, for Seller, a status-history row. The original ADR recorded that choice because the LLD had no profile-create route.

HTTP GET must be safe and read-only. Profile creation is a mutation and cannot remain a GET side effect.

## 2. Chosen profile provisioning lifecycle and rationale

Profile creation now happens in the existing M4 authorized role-grant workflow, `IdentityAdminService.grantRole`, inside the same Unit of Work transaction as the grant insert.

- Buyer grant creates one `buyer.buyer_profile` in `INCOMPLETE`.
- Seller grant creates one `seller.seller_profile` in `DRAFT` and one `seller.seller_status_history` row with reason `ROLE_GRANT_PROVISION`.
- Seller profile creation does not approve Seller access. The grant remains `PENDING` unless an authorized approval workflow sets `APPROVED`.
- Ownership is taken from the verified target principal. Client `user_id`, `buyer_id`, `seller_id` and tenant identifiers are not accepted.
- Provisioning is idempotent through unique `user_id` constraints and `INSERT ... ON CONFLICT (user_id) DO NOTHING`.
- A failed profile insert rolls back the grant, profile, history and audit writes in the same transaction.

A new POST profile-create route was not added. The LLD already places Seller profile creation in onboarding Stage 1 and requires one profile per user per role. Role grant is the explicit provisioning event already present in M4.

## 3. API behavior before and after

| Route | Before | After |
|---|---|---|
| `GET /api/v1/buyers/me` | First authorized GET created a missing Buyer profile | Returns the existing profile, or `404 PROFILE.NOT_PROVISIONED`. No insert. |
| `GET /api/v1/sellers/me` | First authorized GET created a missing Seller profile and history row | Returns the existing profile, or `404 PROFILE.NOT_PROVISIONED`. No insert. Unapproved Seller remains fail-closed. |
| `PATCH /api/v1/buyers/me` | Could move Buyer status to `ACTIVE` when `displayName` was present | Updates display fields only. Status is unchanged. |
| `PATCH /api/v1/sellers/me` | Updated display fields | Updates display fields only. Lifecycle state is unchanged. |

Suspended and disabled principals keep the M4 fail-closed authorization behavior.

## 4. Database migration changes

Migration `ProfileProvisioningCorrection1730000000006`:

- Revokes all `sabkuch_worker` privileges on `buyer.buyer_profile`, `seller.seller_profile` and `seller.seller_status_history`.
- Restricts `sabkuch_api` `UPDATE` to Buyer `display_name`, `version`, `updated_at` and Seller `display_name`, `entity_type`, `version`, `updated_at`.
- Adds CHECK constraints so status-history `new_state` and `prior_state` use the Seller lifecycle vocabulary.

The migration is reversible. Rollback restores table-level API `UPDATE` and worker `SELECT`. Unique `user_id` constraints, Buyer status CHECK, Seller lifecycle CHECK, FORCE RLS and append-only history trigger remain from `ProfileRlsFoundation1730000000005`.

## 5. RLS and runtime role review

Inspected `TypeOrmUnitOfWork.setTenantContext()` and every Buyer/Seller repository path.

- Tenant context is derived from the verified M4 principal and owned profile mapping.
- `set_config(..., true)` runs on the active transaction QueryRunner.
- Profile repositories throw if no transaction is active. They do not fall back to an unscoped connection.
- Transaction-local settings clear after commit and rollback. Pooled reuse and concurrent tenant transactions remain isolated in PostgreSQL tests.
- Missing context returns no tenant rows. Invalid UUID context fails closed.
- Ownership columns are immutable by trigger. Cross-tenant insert/update is denied by RLS `WITH CHECK` and application ownership checks.
- Buyer and Seller contexts cannot read the other role's profile tables.
- Admin has no blanket RLS bypass. Admin tokens are rejected on `/buyers/me` and `/sellers/me`.

Runtime roles remain non-owner, non-superuser and non-`BYPASSRLS`. Tables are owned by `sabkuch_migrator`. FORCE RLS applies to the owner.

## 6. Buyer status review

Buyer statuses remain `INCOMPLETE`, `ACTIVE` and `SUSPENDED`. These values are an M6 domain decision because the LLD requires a Buyer profile status but does not enumerate values. No additional statuses were added.

- Database CHECK constraint `buyer_profile_status_chk` enforces the vocabulary.
- Domain types, DTOs and OpenAPI use the same values.
- Ordinary PATCH cannot send or persist `profileStatus`.
- `sabkuch_api` cannot `UPDATE profile_status`.
- Unresolved lifecycle: transitions from `INCOMPLETE` to `ACTIVE`, and Admin suspension, remain later authorized workflows. Ordinary profile PATCH is not that workflow.

## 7. Seller lifecycle and status-history review

Seller profiles still begin in `DRAFT`. Lifecycle values remain the LLD set: `DRAFT`, `SUBMITTED`, `UNDER_REVIEW`, `APPROVED`, `REJECTED`, `CORRECTION_REQUESTED`, `SUSPENDED`, `BLOCKED`, `REVERIFICATION_REQUIRED`.

- Profile and history CHECK constraints reject invalid states.
- Ordinary Seller PATCH cannot approve, suspend, reject or otherwise change lifecycle state.
- `sabkuch_api` cannot `UPDATE lifecycle_state`.
- Approval remains the M4 Seller grant workflow plus later Admin review. Profile creation does not approve access.
- Provisioning history records actor, prior state `NULL`, new state `DRAFT`, reason and timestamp.

Append-only enforcement is at the database:

- `sabkuch_api` has `SELECT` and `INSERT` on history, not `UPDATE` or `DELETE`.
- Trigger `seller_status_history_append_only` rejects `UPDATE` and `DELETE`.
- `sabkuch_worker` has no history privileges after migration 0006.
- Table owner is `sabkuch_migrator`. Runtime roles are not owners.

Application-level restrictions are not treated as sufficient. PostgreSQL tests using `sabkuch_api` deny history `UPDATE` and `DELETE`.

## 8. Worker access review

M6 has no worker operation that reads or writes Buyer or Seller profiles. The original M6 grant of worker `SELECT` was broader than needed.

Migration 0006 revokes all worker privileges on the three profile tables. Worker `SELECT` now fails with permission denied. If a later worker needs tenant data, it must establish an explicit trusted tenant context inside its transaction. No system-wide worker profile access is granted.

## 9. Audit security review

Profile audit uses the existing M3 `AuditWriter`. No second audit system was added.

- `buyer.profile.created` and `seller.profile.created` are written in the role-grant transaction. Actor identity is the trusted grant actor.
- `buyer.profile.updated` and `seller.profile.updated` are written in the PATCH transaction. Actor identity is the verified principal.
- GET no longer writes create audit events.
- Failed PATCH does not leave a success `*.profile.updated` event.
- Failed grant/profile provisioning rolls back grant, profile and audit writes together.
- Audit payloads contain event metadata only. Display names, credentials, tokens, bank details and KYC contents are not written.
- Request, correlation and trace identifiers are preserved from request context or the grant audit context.
- `audit.audit_event` remains append-only for runtime roles through revoked `UPDATE`/`DELETE` and a database trigger.
- AuditWriter joins the active Unit of Work. An audit failure fails the surrounding mutation.

## 10. Index and query-plan review

Local PostgreSQL evidence, not a production-scale claim:

- Unique indexes: `buyer_profile_user_id_key`, `seller_profile_user_id_key`.
- Lookup indexes: `buyer_profile_user_id_idx`, `seller_profile_user_id_idx`, `seller_status_history_seller_idx`.
- Foreign keys bind profiles to `identity.user_profile` and history to `seller.seller_profile`.

Representative `EXPLAIN` plans on local data with runtime role `sabkuch_api` and transaction-local tenant context:

```
Index Scan using buyer_profile_user_id_idx on buyer_profile
  Index Cond: (user_id = ...)
  Filter: app.user_id / optional app.buyer_id RLS predicate

Index Scan using seller_profile_user_id_idx on seller_profile
  Index Cond: (user_id = ...)
  Filter: app.user_id / optional app.seller_id RLS predicate

Bitmap Index Scan on seller_status_history_seller_idx
  Index Cond: (seller_id = ...)
```

These plans used the intended indexes on the local dataset. Production load testing remains a later deployment gate.

## 11. Integration and regression test evidence

Commands and results:

- `pnpm format`: passed
- `pnpm format:check`: passed
- `pnpm lint`: passed
- `pnpm typecheck`: passed
- `pnpm build`: passed
- `pnpm test:unit`: domain-kernel 8 passed; backend 34 passed; observability 1 passed
- `pnpm test:migrations`: 1 passed
- `pnpm test:integration`: 48 passed
- `pnpm test:e2e`: 8 passed
- `pnpm secret:scan`: passed

PostgreSQL integration coverage includes:

- GET existing Buyer and Seller profiles
- Repeated GET leaves profile and history counts unchanged
- Missing Buyer/Seller profile returns `PROFILE.NOT_PROVISIONED` and inserts nothing
- Role-grant provisioning creates exactly one profile
- Repeated grant does not duplicate profiles
- Pending Seller grant creates a `DRAFT` profile without approval
- Failed Buyer provisioning rolls back the grant and profile
- Unapproved Seller, suspended principal and disabled principal remain fail-closed
- Buyer A/B, Seller A/B, cross-role, missing/invalid context, ownership change, pooling and concurrency isolation
- Invalid Buyer status rejected
- Runtime API cannot change Buyer status or Seller lifecycle columns
- Runtime history and audit `UPDATE`/`DELETE` denied
- Failed profile update writes no success audit event
- Worker profile reads denied

## 12. Remaining limitations and production gates

- Seller onboarding, documents, GST/PAN/FSSAI and bank verification remain deferred.
- Buyer addresses and business-profile completion remain deferred.
- Admin Buyer/Seller management and privileged lifecycle transitions remain deferred.
- Buyer `INCOMPLETE` → `ACTIVE` and Admin suspension workflows are not implemented.
- Live Cognito User Pool verification is not complete.
- Production load testing, WAF/API Gateway and live launch gates remain incomplete.
- M7 is not started.
