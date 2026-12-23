# Local development

Phase 1 platform only. Buyer, Seller and Admin features are not implemented yet.

## Prerequisites

- Node.js 22
- pnpm 10
- Docker Desktop with Compose

## First run

```powershell
copy .env.example .env
pnpm install
pnpm dev:services
pnpm db:migrate
pnpm build
pnpm dev:api
```

Compose maps PostgreSQL to host port `5433` so it does not collide with a local PostgreSQL install on `5432`. Redis stays on `6379`.

API listens on `http://localhost:3000`.

- Liveness: `GET /health/live`
- Readiness: `GET /health/ready`
- Dependency breakdown: `GET /health/dependencies`

## Checks

```powershell
pnpm format:check
pnpm lint
pnpm typecheck
pnpm build
pnpm test:unit
pnpm test:migrations
pnpm test:integration
pnpm test:e2e
```

Database `synchronize` is disabled. Schema changes go through TypeORM migrations. Never commit `.env` or real secrets.
