# ADR-M5-001 — Admin Backend-for-Frontend boundary

**Status:** Accepted  
**Date:** 23 December 2026

## Context

M5 required a secure Admin backend boundary on top of the M4 identity foundation. The canonical LLD places the browser-facing Admin BFF in Next.js: the Admin browser talks only to the Next.js BFF, which stores tokens server-side and calls private NestJS Admin APIs. `apps/admin-web` does not exist yet. The M5 task brief asked for NestJS Admin BFF endpoints and a cookie/CSRF browser model.

LLD §4.3 / ADMIN-01 define nine canonical navigation labels. The M5 task brief listed ten labels, splitting Risk from Access & Settings. LLD §4.8 names capability permissions such as `buyer.read` and `catalogue.moderate`. The M4 catalogue currently contains `admin.dashboard.read`, `admin.buyer.manage`, `admin.seller.review`, `admin.order.manage`, `admin.finance.read` and `admin.access.manage`. AUTH-05 Admin sub-roles remain pending.

## Decision

1. Follow the LLD request path. M5 implements the private NestJS Admin API boundary in `services/backend/src/modules/admin-bff/`. The Next.js cookie BFF, CSRF, server-side token storage and private workload authentication remain later frontend/infrastructure work.
2. Reuse the M4 JWT, session, principal and permission pipeline. Do not add a second token verifier. Add `@AdminOnly()` and `AdminIdentityGuard` so Admin routes require `identity_kind=ADMIN` and an `ADMIN` grant.
3. Use the nine ADMIN-01 navigation labels. Do not invent catalogue, call/support or report permission codes. Omit those navigation items from API responses until the permission matrix is approved.
4. Map currently implemented navigation items only to existing M4 permission codes. Overview uses `admin.dashboard.read`. LLD §4.8 `admin.dashboard.view` remains the audit event name.
5. Implement `GET /api/v1/admin/me`, `GET /api/v1/admin/navigation` and `GET /api/v1/admin/overview`. Overview returns only identity counts and feature-flag facts. Commerce and finance metrics stay deferred and are not zero-filled.
6. Reuse M4 identity tables. Do not add an Admin database or M5 migration.
7. Keep CORS closed by default. Do not store Admin tokens in `localStorage`. Do not claim WAF, API Gateway or private ingress protection without deployment evidence.

## Consequences

- Buyer and Seller tokens cannot call Admin routes.
- Hidden navigation is not authorization. Every Admin endpoint still enforces identity and, where privileged, permission.
- Next.js Admin portal integration must later add HttpOnly/Secure/SameSite cookies, CSRF and private BFF-to-API authentication.
- Live Cognito, MFA/step-up and production WAF remain unverified.
