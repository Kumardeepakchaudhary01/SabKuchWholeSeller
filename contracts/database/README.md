# Physical Database Contract — Work Queue

This directory will contain ERD exports, data dictionary, SQL/TypeORM migrations and migration evidence. The first implementation pass should map the logical entities in LLD §§8 and 19.6 to physical tables.

Do not generate the entire database schema in one unreviewed Cursor response. Implement by bounded context, run migrations against an empty database, verify constraints and RLS, then commit.

Required artifacts:
- `erd.mmd` or `erd.drawio` — entity relationships and ownership.
- `data-dictionary.md` — columns, types, nullability, PII class and retention class.
- `migrations/` — TypeORM migrations committed in source control.
- `rls-policies.md` — table/policy/role/tenant key mapping and negative-test evidence.
- `migration-runbook.md` — expand/migrate/contract, rollback/forward-fix and restore evidence.

Never run destructive schema changes on production as ad-hoc SQL. Never use TypeORM `synchronize` in shared/prod.
