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

## Rollback

`pnpm db:migrate:revert` undoes the last migration only. Revert M3 before reverting M2. If rows have been written in the new shape, prefer a forward-fix migration.

## Deferred from M3

- Monthly partitioning of outbox and audit tables (LLD §8.10).
- Provider webhook inbox tables.
- SQS publisher adapter and dedicated outbox worker process.
- Seller RLS policies (M6).
- Commerce, payment, ledger and payout tables.
