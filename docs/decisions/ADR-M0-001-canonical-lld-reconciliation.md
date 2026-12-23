# ADR-M0-001 — Canonical LLD reconciliation

**Status:** Accepted  
**Date:** 23 December 2026  
**Decision source:** Explicit approval of `docs/M0_CANONICAL_LLD_RECONCILIATION_PROPOSAL.md` CONF-01 through CONF-05, CONF-08 and CONF-09.

## Context

LLD v1.3 contained seven internal contradictions on Seller PO timing, state names, public routes, pagination, Admin labels and the public error envelope. The approved proposal selected one definition for each.

## Decision

1. Persist Seller PO records with the parent order in `CREATED`. Keep them invisible and non-actionable to Sellers until verified capture, then transition them to `SENT_TO_SELLER` and notify.
2. Use the reconciled parent-order machine in LLD §11.1. Quote `DRAFT` / `QUOTED` remain Checkout states.
3. Use one state vocabulary per aggregate, as recorded in LLD §§11 and 19.4.
4. Use the canonical routes in LLD §§9.3 and 19.5. Do not publish aliases.
5. Buyer/Seller pagination is default 25 / max 100. Admin pagination is default 50 / max 200. Cursor pagination is required.
6. Admin navigation uses Overview, Buyers, Sellers & Verification, Products & Catalogue, Orders & Fulfilment, Finance, Calls & Support, Reports & Analytics, and Risk, Access & Settings. §4.8 capability contracts remain authoritative.
7. Success responses use `{ data, meta }`. Errors use RFC 7807 `application/problem+json`.

## Consequences

- `docs/FINAL_LLD_v1.3.md` and dependent specs/contracts were updated.
- Legal, tax, Finance and provider decisions remain PENDING.
- M2 implementation was not started.
