# Testing, Definition of Done and Release Plan

## Test pyramid

1. **Unit**: domain calculations, state transitions, policy decisions, money arithmetic.
2. **Integration**: PostgreSQL/TypeORM migrations, RLS, transactions, outbox/inbox, S3 quarantine, Redis/queue adapters.
3. **Contract**: OpenAPI request/response validation, event JSON schema compatibility, provider adapter fixtures.
4. **API/E2E**: Buyer/Seller/Admin critical journeys using Supertest/Playwright/Maestro or Detox.
5. **Security**: authorization-negative, RLS, CSRF, attestation, replay, upload, PII and dependency scans.
6. **Performance/resilience**: load, stock race, payment timeout, queue backlog, Redis/search/provider outages, DB failover and restore.

## Required critical test cases

- Buyer A cannot read/update Buyer B profile/address/order/case.
- Seller A cannot access Seller B offer/stock/PO/payout/beneficiary.
- Admin UI hides unauthorized action and API rejects it independently.
- Same Finance Maker cannot approve own payout/refund/beneficiary change.
- Duplicate checkout with same key does not create another order/reservation/payment attempt.
- Same idempotency key with changed body returns conflict.
- Two checkouts compete for final stock; only one reserves it.
- Expired quote cannot be paid; changed quote requires Buyer acknowledgement.
- Payment client callback cannot set captured; provider signature/account/amount must validate.
- Duplicate/out-of-order provider events do not double-post ledger or regress state.
- Payment timeout remains UNKNOWN until fetched/reconciled; no blind second charge.
- Every captured payment creates one balanced journal allocation.
- Full/partial refund references original capture and cannot exceed refundable balance.
- Payout requires eligible payable, active verified beneficiary and independent checker.
- Unknown payout blocks resubmission until reconciliation.
- OBD accepted requires valid signed carrier evidence, agent reference and OTP verification reference/outcome; raw OTP never stored.
- OBD refused/missing evidence creates case/hold, not completed delivery or payout.
- Malware/invalid MIME upload remains quarantined and inaccessible.
- Notification failure does not change order/payment/fulfilment state.
- Blocked listing cannot enter checkout even if search projection is stale.

## Feature Definition of Done

A feature is done only when:
- Acceptance criteria are traceable to requirement IDs.
- API and event contracts are updated and validated.
- Database migration and rollback/forward-fix plan are committed.
- Server-side authentication, permission, tenant and object checks exist.
- State transitions and idempotency are explicit.
- Audit/outbox behavior is correct.
- Loading/empty/error/offline/conflict/permission states are implemented.
- Unit, integration and relevant E2E/negative tests pass.
- No secrets/PII are exposed; logs and exports are redacted.
- Observability and operational handling exist for the workflow.
- CI checks are green and the diff has been reviewed.

## Release sequence

- Local development: deterministic fake providers, synthetic data, no live keys.
- Development: isolated resources and sandbox credentials only.
- Staging: production-like topology, full E2E, provider sandbox, load/security/restore tests.
- Production: separate accounts/secrets/keys, least-privilege IAM, all P0 gates satisfied, canary, rollback and monitoring.

## Release blockers

No production go-live with missing DEC-01/02/03, tax/invoice mapping, live PG/RazorpayX evidence, carrier OBD proof for enabled PIN/category, RLS/authZ failures, Critical/High security findings without approved exception, failed reconciliation, untested backups/DR, unowned DLQs, or missing incident/on-call runbooks.
