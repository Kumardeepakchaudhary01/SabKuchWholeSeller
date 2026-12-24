# ADR-M7-001 — Design tokens and UI shells

**Status:** Accepted  
**Date:** 24 December 2026

## Context

M7 requires a shared design-token package, one React Native Guest/Buyer/Seller shell, a Next.js Admin layout shell, and reusable loading/empty/error primitives. Before M7, the repository contained only the NestJS API, backend service and two shared packages. `apps/mobile`, `apps/admin-web` and `packages/design-tokens` did not exist.

LLD §2.1 and §20.9 already select React Native and Next.js. TECHNICAL_DECISIONS records the same stack. Adding those frameworks is therefore the documented M7 architecture, not a new product decision.

`contracts/design-tokens.json` is the token-value source of truth. `docs/FRONTEND_DESIGN_SYSTEM.md` also names elevation, icon sizes, touch targets and typography ranges that the JSON contract does not define. Numeric layout breakpoints are absent from both documents.

M5 implemented the private NestJS Admin API boundary and deferred the Next.js cookie BFF, CSRF and server-side token storage.

## Decision

1. Create `packages/design-tokens` as the only runtime token package. Mobile and Admin consume it. The package vendors a copy of `contracts/design-tokens.json` and unit tests fail if the copy drifts.
2. Record missing contract tokens instead of inventing replacement values or a second token system.
3. Create `apps/mobile` as one React Native application with Guest, Buyer and Seller navigation shells. Real session/role APIs are not wired in M7. A clearly marked development fixture may switch shells for presentation only.
4. Create `apps/admin-web` as a Next.js App Router portal. Browser components must not call private NestJS Admin APIs. M7 does not implement cookie sessions, CSRF or token storage. Admin navigation uses a development fixture for presentation and continues to treat backend permission checks as authoritative.
5. Keep React Navigation and a component library out of M7. Shells use platform primitives so no extra major navigation dependency is introduced.
6. Do not change backend modules, migrations or API contracts.

## Consequences

- Native host scaffolding is recorded in ADR-M7-003. Device verification, Maestro/Detox and Playwright remain outstanding until the local environment can run them.
- Next.js cookie BFF integration remains outstanding after M7.
- Catalogue, checkout, Seller operations and the nine Admin business modules remain unimplemented.
