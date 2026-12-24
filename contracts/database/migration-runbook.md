# Migration runbook

## Local commands

```powershell
$env:PATH = "$env:LOCALAPPDATA\pnpm-home;$env:LOCALAPPDATA\pnpm-home\node_modules\.bin;$env:PATH"
pnpm dev:services
pnpm db:migrate
pnpm test:migrations
pnpm db:migrate:revert
```

Migrations run as `sabkuch_migrator`. Runtime API connections use `sabkuch_api`. `synchronize` remains false.

## Applied migrations

1. `BootstrapPlatform1730000000001` — schemas, runtime-role checks, `platform.schema_bootstrap`.
2. `PlatformFoundation1730000000002` — outbox, idempotency, feature flags, operation jobs, append-only audit events.
3. `ApiFoundation1730000000003` — idempotency replay columns and `platform.consumer_inbox`.
4. `IdentityFoundation1730000000004` — identity, grants, sessions and Admin identity.
5. `ProfileRlsFoundation1730000000005` — Buyer/Seller profiles and FORCE RLS.
6. `ProfileProvisioningCorrection1730000000006` — read-only profile GET and grant-time provisioning.
7. `SellerOnboardingDocuments1730000000007` — document, compliance and Seller onboarding tables, FORCE RLS, review permissions, and `seller.transition_lifecycle`.
8. `SellerLifecycleTransitionGuard1730000000008` — binds `seller.transition_lifecycle` to `app.seller_id` and the stored lifecycle vocabulary.
9. `DocumentEvidenceSupersession1730000000009` — adds non-destructive evidence state and replacement links. Failed or rejected documents stay recorded. Only one ACTIVE CLEAN document may exist per Seller and category.

## Rollback

`pnpm db:migrate:revert` undoes the last migration only. Revert later milestones before earlier ones. If rows have been written in the new shape, prefer a forward-fix migration.

M8 rollback drops document/compliance tables, onboarding/beneficiary tables, review permissions and `seller.transition_lifecycle`. Reverting `DocumentEvidenceSupersession1730000000009` drops evidence-state and replacement columns only. It does not delete stored objects or M6 Seller profiles.

## Deferred

- Monthly partitioning of outbox and audit tables (LLD §8.10).
- Provider webhook inbox tables.
- SQS publisher adapter and dedicated outbox worker process.
- Commerce, payment, ledger and payout tables.
- Production S3/KMS/scanner adapters and live document review.
