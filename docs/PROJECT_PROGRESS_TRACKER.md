# Project Progress Tracker

**Updated:** 23 December 2026  
**Current milestone:** M0 COMPLETED; M1 COMPLETED; M2 COMPLETED; M3 COMPLETED; M4 NOT STARTED.

This tracker records actual repository status. A design statement or unchecked gate is not implementation evidence. Production readiness and live launch gates are not complete.

## Milestone summary

| Milestone | Name | Status | Evidence |
|---|---|---|---|
| M0 | Scope lock and decision log | COMPLETED | Decision log, ADR-M0-001, reconciled LLD/specs/contracts, and post-application validation of M0-08 |
| M1 | Repository, CI and local developer platform | COMPLETED | Monorepo, pnpm lockfile, Compose, NestJS health/config/logging, TypeORM migrations, CI workflow |
| M2 | TypeORM migrations, DB roles, domain-kernel Money/IDs, platform tables | COMPLETED | Domain kernel, pool/shutdown config, migration `PlatformFoundation1730000000002`, and local test evidence |
| M3 | API contracts, errors, idempotency, audit and outbox foundation | COMPLETED | Problem+json, success envelope, idempotency, audit writer, outbox dispatcher, migration `ApiFoundation1730000000003`, and local test evidence below |
| M4 | Security foundation and identity | NOT STARTED | — |
| M5–M22 | Later catalogue, commerce, finance, fulfilment and hardening | NOT STARTED | — |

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

**Status:** NOT STARTED.

## Next allowed work

M4 may start only when explicitly requested. Identity/session work must not enable live financial flags or invent pending DEC/tax/provider facts. Production readiness and live launch gates remain incomplete.
