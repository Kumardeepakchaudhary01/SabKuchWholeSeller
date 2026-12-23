# ADR-M2-001 — Database foundation and platform tables

**Status:** Accepted  
**Date:** 23 December 2026

## Context

M2 required TypeORM migrations, domain-kernel Money/IDs, and the first platform tables. The LLD names both logical and physical entities, and Database Design Guide grouped audit with platform tables.

## Decision

1. Keep `synchronize: false` and versioned TypeORM migrations.
2. Put Money, UUIDv7 IDs, clock, errors, aggregate conventions and domain-event envelope in `@sabkuch/domain-kernel`. Repository and transaction implementations stay in the backend.
3. Create `platform.outbox_event`, `platform.idempotency_record`, `platform.feature_flag`, `platform.operation_job` and `audit.audit_event`.
4. Follow LLD §8.2 for audit schema ownership.
5. Seed LLD §20.8 live flags as disabled.
6. Defer monthly partitioning, webhook inbox tables, Seller RLS and commerce schemas.

## Consequences

- Canonical LLD text was not changed.
- IDEM-01 retention remains provisional; the table stores `expires_at` only.
- Live flags cannot be enabled without `approval_evidence_ref`.
