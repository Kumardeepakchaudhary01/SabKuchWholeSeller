# Pre-M4 readiness report

**Date:** 23 December 2026  
**Task:** Git baseline, security and repository safety before M4  
**M4 status:** NOT STARTED  
**Production readiness / live launch:** NOT COMPLETE

This report records preparation evidence only. It does not start M4 and does not change M0–M3 completion status.

## 1. Repository status

The workspace contains the M0–M3 implementation: monorepo, Compose services, TypeORM migrations, API envelopes, idempotency, audit writer and outbox foundation.

Before this task, the workspace was **not** a Git repository.

## 2. Git initialization status

Git was initialized in the project root with branch `main`. No existing Git history was rewritten. No second repository was created.

## 3. Current branch

`main`

## 4. Existing remote status

No Git remote is configured.

A public GitHub repository was mentioned earlier in conversation, but this preparation task did not add a remote, invent a URL, create a repository, or push.

Recommended next step, requiring explicit approval:

1. Prefer a **private** remote for this marketplace codebase.
2. Add the remote only after the owner confirms the URL.
3. Push `main` only after explicit approval.
4. Do not force-push.

## 5. Git baseline commit hash

Recorded after the baseline commit is created. See the final preparation response for the hash if the commit succeeds.

## 6. Files staged and committed

The baseline includes source, tests, contracts, docs, Compose, CI workflow, lockfile and safe example configuration.

Excluded from the baseline:

- `.env`
- `node_modules/`
- `dist/`
- coverage and local Compose data
- IDE temporary files

## 7. Sensitive-file protection review

- `.env` exists locally and contains local development placeholders. Values are not reproduced here.
- `.env` is ignored by Git and was not staged.
- No `.pem`, `.key`, `.p12` or private-key files were found in the project tree outside ignored dependency directories.
- `.env.example` contains LocalStack placeholders (`localstack`) and Cognito placeholder strings. These are not production credentials.
- Secret scan passed after Git initialization.
- No previously tracked secrets were found because the repository had no Git history.

If a real credential is later found in Git history, rotate it immediately. Do not rewrite history or force-push without approval.

## 8. `.gitignore` changes

`.gitignore` now excludes:

- `.env`, `.env.*`, `.env.local`, `.env.development.local`, `.env.production.local`
- Safe exceptions: `.env.example`, `.env.template`
- AWS credential directories/files, private keys, certificates with key material, token files and local secret files
- Existing dependency, build, log and IDE ignores

## 9. Environment template changes

`.env.example` now includes Cognito placeholders:

- `COGNITO_USER_POOL_ID=your-test-user-pool-id`
- `COGNITO_ISSUER=your-test-cognito-issuer`
- `COGNITO_CLIENT_ID=your-test-app-client-id`
- `COGNITO_JWKS_URI=your-test-cognito-jwks-uri`

The local `.env` file was not overwritten.

Runtime configuration validation in `services/backend/src/config/env.schema.ts` was left unchanged. Cognito variables are documented for M4 and are not yet required at process start.

## 10. Cognito test environment preparation

See `docs/COGNITO_TEST_ENVIRONMENT.md`.

- No AWS User Pool was created or modified.
- No production Cognito endpoint was contacted.
- No AWS SDK packages were added.
- Local mocked tests remain the default until a dedicated test User Pool exists.

## 11. Dependency and package manager review

- Package manager: pnpm 10.15.1
- Node: v24.18.0, within `>=22 <25`
- Lockfile: `pnpm-lock.yaml` present and consistent (`pnpm install --frozen-lockfile` succeeded)
- Workspace: `apps/*`, `packages/*`, `services/*`
- Scripts were not changed
- Dependencies were not upgraded
- Build-script approval is limited to `@nestjs/core` and `esbuild` via `onlyBuiltDependencies`

Concern: remote CI has not run because no remote is configured.

## 12. M0–M3 verification results

Executed locally on 23 December 2026:

| Check | Command | Result |
|---|---|---|
| Frozen install | `pnpm install --frozen-lockfile` | passed; lockfile up to date |
| Format | `pnpm format:check` | passed |
| Lint | `pnpm lint` | passed |
| Typecheck | `pnpm typecheck` | passed |
| Build | `pnpm build` | passed |
| Unit tests | `pnpm test:unit` | domain-kernel 8 passed; backend 16 passed; observability 1 passed; api unit: no tests found, exit 0 |
| Migration tests | `pnpm test:migrations` | 1 passed |
| Apply migrations | `pnpm db:migrate` | Applied 0 migration(s); schema already current |
| Integration tests | `pnpm test:integration` | 5 suites, 14 passed |
| E2E tests | `pnpm test:e2e` | 2 suites, 5 passed |
| Secret scan | `pnpm secret:scan` | passed |

Failed tests: none.  
Skipped tests: none reported.  
Tests not executable due to missing infrastructure: none; Compose Postgres, Redis, Meilisearch and LocalStack were healthy.

## 13. Known failures and limitations

- Remote CI has not run.
- No Git remote is configured.
- Identity/Cognito is not implemented.
- SQS adapter and dedicated outbox worker are not wired.
- Provider webhook inbox is not implemented.
- IDEM-01 retention remains provisional.
- Live flags remain false.
- Production readiness and live launch gates remain incomplete.
- Git commit identity may be unset on this machine; if the baseline commit cannot be created, the owner must configure Git identity locally. This task did not change Git config.

## 14. Remaining manual steps before M4

1. Confirm Git author identity if the baseline commit is blocked.
2. Decide whether to connect a **private** remote; do not push without approval.
3. Create a dedicated non-production Cognito User Pool when ready for real integration tests.
4. Keep production Cognito, production credentials and real customer identities out of local `.env` and Git.
5. Start M4 only after this preparation is accepted.

M4 remains NOT STARTED.
