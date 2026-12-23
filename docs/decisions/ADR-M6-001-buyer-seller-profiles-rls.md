# ADR-M6-001 — Buyer/Seller profiles and PostgreSQL RLS

**Status:** Accepted
**Date:** 23 December 2026

## Context

M6 required Buyer and Seller business profiles on the M4 identity foundation, plus PostgreSQL row-level security. The M6 task brief listed routes such as `/buyer/me/profile`. LLD §9.3 names `GET/PATCH /buyers/me` and `GET/PATCH /sellers/me`. LLD §8.6 and §8.12 require Seller RLS with transaction-local `app.seller_id`, FORCE RLS, and no Admin blanket bypass. LLD §18.1 allows one Buyer profile and one Seller profile per user at launch.

The LLD Seller RLS example assumes `seller_id` is already known. `/sellers/me` must resolve the profile from `user_id` before `seller_id` exists in request context. Buyer profile status values are not enumerated in the LLD. Seller legal name is listed on `seller.seller_profile` but onboarding and verification are out of M6 scope.

## Decision

1. Publish only the canonical LLD routes `GET/PATCH /api/v1/buyers/me` and `GET/PATCH /api/v1/sellers/me`. Do not add aliases.
2. Reuse `identity.user_profile`. Create `buyer.buyer_profile`, `seller.seller_profile` and append-only `seller.seller_status_history`. Enforce unique `user_id` per profile table.
3. Keep M4 fail-closed Seller approval: only an approved Seller grant can select the Seller role or call Seller profile APIs. Unapproved Sellers cannot read protected Seller data.
4. Resolve tenant context only from the verified principal and owned profile. Set `app.user_id`, optional `app.buyer_id`/`app.seller_id`, and `app.actor_ref` with `set_config(..., true)` inside the active Unit of Work transaction.
5. Profile RLS requires `app.user_id` so a principal can load only its own row. When `app.buyer_id` or `app.seller_id` is also set, the tenant column must match. History rows require `app.seller_id`.
6. Apply FORCE RLS. Runtime roles remain non-owner, non-superuser and non-BYPASSRLS. Admin APIs do not receive a bypass policy. Future Admin Seller access must set a specific verified `seller_id` after RBAC.
7. HTTP `GET` is read-only. Buyer and Seller profiles are created only inside the authorized M4 role-grant transaction. Buyer profiles start as `INCOMPLETE`. Seller profiles start as `DRAFT` and Seller grant approval remains a separate fail-closed workflow. Missing profiles return `404 PROFILE.NOT_PROVISIONED`. Buyer statuses `INCOMPLETE | ACTIVE | SUSPENDED` are an M6 engineering foundation, not a legal or tax rule.
8. Omit legal name, GST, PAN, bank and address fields from M6. Those remain later onboarding work.
9. `sabkuch_worker` has no M6 profile-table privileges. `sabkuch_api` may update only non-privileged profile display columns.

## Consequences

- Buyer A cannot read or change Buyer B rows at the database boundary.
- Seller A cannot read or change Seller B rows at the database boundary.
- Pooled connections cannot keep tenant context after commit or rollback.
- Admin profile management remains unimplemented and fail-closed.
- Cross-schema FKs from profile tables to `identity.user_profile` are accepted as a documented exception.
- The original M6 local implementation created missing profiles on first authorized GET. That side effect was withdrawn by the M6 architecture correction. See `docs/milestones/M6_ARCHITECTURE_CORRECTION_REPORT.md`.
