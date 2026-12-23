# RLS policy register

M2 foundation tables are not Seller-owned. Runtime roles remain non-owner, non-superuser and `NOBYPASSRLS`.

| Table | RLS | Notes |
|---|---|---|
| platform.outbox_event | Not enabled | Platform table; worker/API grants only |
| platform.idempotency_record | Not enabled | Scoped by application unique key |
| platform.feature_flag | Not enabled | Runtime roles are read-only |
| platform.operation_job | Not enabled | Platform jobs |
| audit.audit_event | Not enabled | Append-only; runtime UPDATE/DELETE revoked |
| platform.consumer_inbox | Not enabled | Consumer dedupe; runtime UPDATE/DELETE revoked |

Seller-owned table RLS and the mandatory cross-tenant negative suite remain M6.
