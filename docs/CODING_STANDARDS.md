# Production Coding Standards

## Non-negotiable separation of concerns

Use a layered modular monolith. Do not put all logic in one file or a god service.

For each backend feature, separate responsibilities into:
1. **Domain** — entities/aggregates, value objects, business policies, state transitions and domain errors. No NestJS/ORM/HTTP/provider dependencies.
2. **Application** — use cases/commands/queries, transaction orchestration, ports/interfaces and authorization context requirements.
3. **Infrastructure** — TypeORM entities/repositories, SQL queries, provider SDK adapters, S3/Redis/SQS implementations.
4. **Presentation** — NestJS controllers, route metadata, DTO schemas, serialization and HTTP mapping only.
5. **Tests** — domain unit tests, use-case tests, repository/integration tests, API contract tests and E2E tests.

## Backend rules

- One use case per meaningful command/query; avoid huge multipurpose services.
- Use explicit dependency injection through interfaces/tokens for provider and persistence ports.
- Use transactions for aggregate + audit + outbox consistency. Never keep a DB transaction open during external HTTP calls.
- Validate all DTOs at boundaries; whitelist allowed fields; reject unknown unsafe fields for sensitive commands.
- Use typed results/errors and stable public error mapping; do not return raw exceptions.
- Repository methods must express scope/tenant requirements. Do not fetch unrestricted records and filter them later in controllers.
- No direct cross-module table writes.
- Use decimal-safe Money value object; no `number` arithmetic for rupee/paise calculations.
- Every mutating workflow uses state-machine transitions, expected aggregate version and idempotency where required.

## Frontend rules

- Separate screens/pages, reusable components, hooks/view-models, API client, schemas/types, navigation, theme tokens and feature state.
- Components render and collect user intent; they do not calculate financial truth or enforce authorization.
- Use generated OpenAPI types/clients. No duplicate manually typed response contracts.
- Keep form validation aligned with server contracts; backend remains authoritative.
- Handle loading, empty, offline, error, conflict, permission denied and pending/unknown states explicitly.
- Do not auto-retry non-idempotent/financial commands without the same idempotency key and a server-confirmed retry policy.
- Avoid giant screen files, giant hooks and business logic in JSX.

## General standards

- TypeScript strict mode. Avoid `any`; if an integration SDK forces it, isolate it at the adapter boundary and validate immediately.
- Small functions, clear names and early returns. Comments explain why, not restate code.
- Do not overuse design patterns. Use Factory/Strategy/Adapter where provider or policy variation exists; avoid global mutable Singleton state.
- No secrets in source, fixtures, logs, screenshots or documentation.
- Never silently swallow exceptions or return fake success.
- Make changes narrowly; do not rewrite unrelated modules during a feature task.
- Update docs/contracts/tests in the same change as behavior.
