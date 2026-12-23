# ADR-M3-001 — API, idempotency, audit and outbox foundation

**Status:** Accepted  
**Date:** 23 December 2026

## Context

M3 required the HTTP contract, idempotency, audit writer and outbox dispatcher on top of the M2 platform tables. Identity, SQS workers and provider webhooks are later milestones.

## Decision

1. Success responses use `{ data, meta.requestId, meta.serverTime }`. Errors use RFC 7807 `application/problem+json`.
2. Reuse `platform.idempotency_record` and add `correlation_id` plus `response_body` so same-key/same-hash retries can replay the original safe body.
3. Keep IDEM-01 retention at the provisional 7-day default via `IDEMPOTENCY_RETENTION_DAYS`.
4. Write audit rows through a dedicated writer, serialize the hash chain with `pg_advisory_xact_lock`, and keep `audit.audit_event` append-only.
5. Record outbox events only inside the owning transaction. Dispatch with `FOR UPDATE SKIP LOCKED` leases. Deduplicate consumers in `platform.consumer_inbox`.
6. Use a local in-process publisher until the SQS worker is implemented. Do not enable live provider integrations.
7. Do not change the canonical LLD. Map reused idempotency keys to `API.IDEMPOTENCY_KEY_REUSED` from LLD §9.8.

## Consequences

- Mutating routes currently use principal `unauthenticated` until identity exists.
- Health probes remain unenveloped operational endpoints.
- Starter OpenAPI remains partial; full route coverage is still P-18.
