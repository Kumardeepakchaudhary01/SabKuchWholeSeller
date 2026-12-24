# ADR-M8-003 — Seller blocking authorization

**Status:** Accepted  
**Date:** 24 December 2026  
**Decision source:** Approved M8 product rule for blocking an approved Seller.  
**Related:** ADR-M8-001, LLD §§3.3, 3.5, 11.4, 12.8.

## Context

M8 can move a Seller from `APPROVED` to `BLOCKED`. Operational Seller authorization previously trusted the Seller grant `APPROVED` flag alone. After a block, that grant can remain `APPROVED` as the historical approval record. A blocked Seller could therefore keep operational Seller role access unless lifecycle is also enforced.

LLD §3.3 and §11.4 allow `APPROVED -> BLOCKED`. They do not define a `BLOCKED -> APPROVED` or other unblock transition. Functional Spec wording about unblock/reactivate is not an approved Seller lifecycle transition.

## Decision

### 1. Lifecycle is authoritative for operational Seller access

- Blocking changes Seller lifecycle to `BLOCKED`. The historical approval grant stays `APPROVED`.
- Operational Seller APIs require both an `APPROVED` Seller grant and a lifecycle that is not `BLOCKED` or `SUSPENDED`.
- An `APPROVED` grant cannot bypass a `BLOCKED` lifecycle.
- Pending Seller onboarding and own-document routes remain available only while the grant is active and the lifecycle is not `BLOCKED` or `SUSPENDED`.
- `GET /api/v1/me` and `GET /api/v1/sellers/me/onboarding` return the current lifecycle so Seller-facing status shows `BLOCKED` rather than a stale Approved grant badge.
- `GET/PATCH /api/v1/sellers/me` remain operational and fail closed while blocked.

### 2. Session and role access

- On block, any active session `SELLER` role is cleared and `roleVersion` is incremented.
- The whole application session is not revoked, so a Buyer role on the same account can continue.
- Existing JWTs fail closed on the next API call because principal resolution re-reads grant and lifecycle.
- New `POST /session/active-role` attempts cannot select `SELLER` while lifecycle is `BLOCKED` or `SUSPENDED`.

### 3. Audit and history

- The approval decision, Seller account, profile, documents and status history remain.
- Block records Admin actor, reason, timestamp, status history, audit and outbox events, including `seller.status_changed` and `seller.blocked`.

### 4. Unblock

No approved unblock transition exists. M8 does not add an unblock route or silently restore access. AUTH-14 records the missing product decision. Until that decision is approved, a blocked Seller stays blocked.

Proposed transition for later approval, not implemented:

`BLOCKED -> APPROVED` only by an authorized Admin action with reason, after a documented appeal/re-onboarding rule.

## Consequences

- Blocking immediately removes operational Seller access even if the grant remains `APPROVED`.
- Catalogue, inventory and order modules must use the same operational Seller lifecycle gate when they are implemented.
- AUTH-05, AUTH-06, DEC-05, PRV-07, PRIV-01, PAYOUT-03 and AUTH-14 remain pending.
- Local M8 acceptance is not production readiness.
