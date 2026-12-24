# Database Design and Migration Guide

## Authority

PostgreSQL is the source of truth. The logical entity catalogue in LLD §8 and §19.6 is authoritative for domain coverage. This file governs how logical entities become physical DDL and TypeORM migrations.

## Required physical design outputs

1. ER diagram with ownership/bounded-context boundaries.
2. Data dictionary: column, SQL type, nullability, default, meaning, PII classification and lifecycle.
3. Primary/foreign/unique/check constraints.
4. Index inventory with query justification and expected filters/sort.
5. RLS policies and database role matrix.
6. Migration plan, backfill strategy, lock/downtime assessment, rollback or forward-fix plan.
7. Retention and deletion handling for personal data and audit/financial records.

## Mandatory conventions

- Explicit migrations only; `synchronize: false` in dev shared, staging and production.
- Use UUIDv7 IDs, `TIMESTAMPTZ` UTC, integer paise `BIGINT` and ISO currency code.
- No floats for money. Do not store calculated totals without a clear snapshot/source-of-truth rationale.
- Posted ledger entries, audit events, stock movements, provider events and confirmed order economics are append-only/immutable.
- Use optimistic aggregate versions for state transitions.
- Add unique constraints for idempotency scope and provider event identity.
- Use deterministic lock ordering for cross-line inventory reservation.
- Database runtime roles must not be table owner, superuser or `BYPASSRLS`.
- Set tenant context transaction-locally and test pooled-connection cleanup after commit and rollback.
- Store bank/KYC and other restricted values encrypted or as private object references; never put raw files in database blobs without a documented reason.

## Required logical domains

Identity/access: users, roles, role_grants, sessions, admin identities, devices.
Buyer: buyer_profiles, business_profiles, addresses.
Seller/compliance: sellers, seller_documents, beneficiary_versions, verification_cases.
Catalogue: categories, listings, offers, SKUs, media, price_versions, markup_rules, tax_rule_versions.
Inventory: inventory, reservations, stock_movements.
Checkout/orders: carts, quotes, quote_lines, parent_orders, seller_pos, order_lines. Seller PO rows are created with the parent order in `CREATED` and become Seller-visible only at `SENT_TO_SELLER` after verified capture. Canonical state names are the reconciled LLD §§11 and 19.4.
Payments/logistics: payments, payment_attempts, shipments, shipment_events, obd_events.
Support: cases, case_evidence, replacement_orders. Refund records remain in the Payments schema at launch unless an ADR formalizes a separate schema owner (LLD §5.2, §18.1).
Finance: ledger_accounts, ledger_journals, ledger_entries, payables, payouts, holds, reconciliation_runs/items.
Platform: audit_events, outbox_events, webhook_events, idempotency_records, operation_jobs, feature_flags.

M2 physical mapping follows LLD §8.2 schema ownership: `platform.outbox_event`, `platform.idempotency_record`, `platform.feature_flag`, `platform.operation_job`, and `audit.audit_event`. The Database Design Guide previously grouped audit with platform tables; the physical owner is the `audit` schema.

M3 extends `platform.idempotency_record` with `correlation_id` and `response_body` for safe replay, and adds `platform.consumer_inbox` for consumer event-id deduplication required by LLD §12.6. Provider webhook inbox tables and monthly partitioning remain later milestones.

M6 adds `buyer.buyer_profile`, `seller.seller_profile` and `seller.seller_status_history` through migration `ProfileRlsFoundation1730000000005`. Each profile has a unique `user_id` foreign key to `identity.user_profile`. That cross-schema FK is a documented exception required to bind business profiles to the M4 principal. Runtime roles `sabkuch_api` and `sabkuch_worker` are not table owners, superusers or `BYPASSRLS`. Profile tables use `ENABLE` and `FORCE ROW LEVEL SECURITY`. Tenant context is set only with transaction-local `set_config(..., true)` for `app.user_id`, `app.buyer_id`, `app.seller_id` and `app.actor_ref`. Missing context returns no tenant rows. Admin has no blanket RLS bypass.

Migration `ProfileProvisioningCorrection1730000000006` revokes all worker privileges on the profile tables, because M6 has no worker profile operation. `sabkuch_api` keeps `SELECT`/`INSERT` and column-level `UPDATE` on display fields, `version` and `updated_at` only. Buyer `profile_status` is constrained to `INCOMPLETE | ACTIVE | SUSPENDED`. Seller lifecycle and status-history states are constrained to the LLD Seller lifecycle values. `seller.seller_status_history` remains append-only for runtime roles through revoked `UPDATE`/`DELETE` plus a database trigger. Profile rows are inserted only by the role-grant provisioning transaction.

M8 adds `document.upload_session`, `document.document_object`, `compliance.verification_case`, `compliance.verification_document`, `compliance.compliance_decision`, `seller.seller_onboarding_profile` and `seller.seller_beneficiary` through migration `SellerOnboardingDocuments1730000000007`. Document owns bytes and storage state. Compliance owns review state. Seller owns onboarding fields and lifecycle. `sabkuch_api` still cannot directly `UPDATE seller.seller_profile.lifecycle_state`; lifecycle changes go through `SECURITY DEFINER` `seller.transition_lifecycle`. KYC values are envelope-encrypted. AUTH-06, DEC-05, PRV-07, PRIV-01 and PAYOUT-03 remain pending and are not encoded as guessed legal rules.

Migration `DocumentEvidenceSupersession1730000000009` adds `evidence_state`, `replaces_document_id` and `superseded_by_document_id`. A CLEAN replacement becomes the only ACTIVE evidence for that Seller and category. The original object, scan result and audit history remain. PRIV-01 still forbids destructive deletion. See ADR-M8-002.

Seller blocking uses the existing `seller.seller_profile.lifecycle_state`. No new table is required. Operational Seller authorization reads the current lifecycle on each request. AUTH-14 unblock remains pending. See ADR-M8-003.

## High-risk constraints to implement explicitly

- One quote may be consumed by at most one parent order.
- One parent order may have one Seller PO per Seller grouping.
- Provider event identity is unique per provider account.
- Idempotency scope/key is unique and request hash is persisted.
- Confirmed order line price/tax/markup/discount snapshots cannot be changed.
- Posted journal entries cannot be updated/deleted by runtime roles.
- Inventory reserved quantity cannot exceed sellable quantity and cannot become negative.
- Processed + pending + unknown refund amount cannot exceed the remaining refundable amount.
- Payout cannot target an unverified/held beneficiary or held payable.
- A role grant must be auditable and cannot be self-created from a client request.

## Migration workflow

Use expand → deploy compatible code → backfill with resumable/idempotent job → validate row counts/invariants → switch reads/writes → later contract/drop old schema. Never combine a destructive schema change with the first release that stops using the old field. Financial/RLS/audit changes require review and restore test.
