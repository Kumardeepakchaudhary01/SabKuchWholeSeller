# M0 Canonical LLD Reconciliation Proposal

**Document ID:** SKW-M0-LLD-RECON-001  
**Date:** 23 December 2026  
**Status:** APPROVED AND APPLIED on 23 December 2026 for CONF-01 through CONF-05, CONF-08 and CONF-09.  
**Canonical LLD edited:** Yes, after explicit approval. See `docs/decisions/ADR-M0-001-canonical-lld-reconciliation.md`.  
**M0 status:** Technical reconciliation applied. Post-application validation found no remaining live contradictory definitions for the seven approved conflicts.

This document analysed the seven remaining internal contradictions in LLD v1.3 and recommended one canonical definition for each conflict. Those recommendations were approved on 23 December 2026 and applied to the LLD and dependent documents. Historical contradiction quotes below describe the pre-reconciliation state.

## 1. Executive summary

The first M0 conflict-resolution pass closed seven duplicate-spec conflicts where LLD v1.3 was internally consistent. The seven remaining LLD-internal contradictions were then approved and applied:

| ID | Topic | Recommended canonical definition | Decision type |
|---|---|---|---|
| CONF-01 | Seller PO creation timing | Persist Seller PO records in the parent-order transaction; keep them invisible and non-actionable to Sellers until verified `payment.captured`; then send/notify | Engineering, with product confirmation of Seller visibility |
| CONF-02 | Parent-order state names | Parent order starts at `CREATED` / `PAYMENT_PENDING`; quote states stay in Checkout; keep OBD-aware fulfilment states from §11.1 and unknown/exception states from §19.4 | Engineering |
| CONF-03 | Related aggregate state names | Use the more complete detailed machines already in the LLD; do not implement both name sets | Engineering |
| CONF-04 | Public API route names | Use resource paths consistent with `/sellers/me/...` and the PaymentIntent aggregate; one path per operation | Engineering |
| CONF-05 | Pagination defaults | Buyer/Seller default 25 / max 100; Admin default 50 / max 200; cursor pagination required | Engineering |
| CONF-08 | Admin information-architecture labels | Use Functional Spec §6 / LLD §19.14 navigation labels, while preserving every §4.3 / §4.8 capability and permission contract | Product / stakeholder confirmation required |
| CONF-09 | Public error envelope | RFC 7807 `application/problem+json` from §9.8, with the stable platform fields required by §9.1 | Engineering |

These recommendations were approved and applied. They are recorded in ADR-M0-001 and `docs/DECISION_LOG.md`.

Pending business and provider decisions, including PRICE-10 and METRIC-01, remain PENDING. This proposal does not approve markup, commission, GMV discount treatment, legal model, tax, provider capability, OBD coverage, privacy, or production gates.

## 2. Authority and method

Authority used:

1. `docs/FINAL_LLD_v1.3.md` for architecture, security and financial invariants.
2. `docs/PRODUCT_REQUIREMENTS_v1.0.md` for product behaviour where it does not conflict with the LLD.
3. `docs/DECISION_LOG.md` for the current conflict register.

Method:

- Quote or identify both conflicting LLD references.
- Prefer a definition that preserves confirmed invariants: capture before fulfilment, Seller isolation, OBD evidence, unknown provider outcomes, maker/checker, and server authority.
- Do not treat §19 as an automatic winner over earlier sections. §19 says it is an authoritative refinement of §§8–17, but several §19 summaries drop detail that later or earlier sections still require.
- Combine only states, paths or labels that already exist in the LLD or Functional Spec. Do not invent new business states.
- Leave legal, tax, Finance and provider facts PENDING.

## 3. Conflict analyses

### CONF-01 — Seller PO creation timing

**Conflicting references**

- LLD §10.1: after quote confirmation, `CreateOrderUseCase` creates one Buyer order, groups lines by Seller, “create separate Seller POs through Procurement owner command”, then `PAYMENT_PENDING`.
- LLD §10.2: after verified capture, “Order consumer -> idempotently confirms order and triggers Procurement”.
- LLD §10.3: “After captured event, Procurement creates one PO per Seller group or fulfilment origin.”
- LLD §12.3: `order.created` consumers include Procurement; `payment.captured` consumers also include Procurement.
- LLD §19.7: `order.confirmed / seller_po.created` are produced by “Order/Procurement modules in the parent-order transaction”.
- Functional Spec §5.6 and §11: Seller notification of a paid/confirmed PO happens only after confirmed capture.

**What differs**

The LLD defines two creation moments for the same Seller PO record: with the unpaid parent order, or only after capture. §19.7 also places `seller_po.created` in the parent-order transaction, which is not the same moment as §10.3.

**Implementation consequences**

- Database uniqueness “one Seller PO per Seller grouping per parent order” (LLD §19.6) needs a defined creation transaction.
- If POs are created only after capture, an unpaid parent order has no Seller allocation records.
- If POs are created before capture and immediately shown to Sellers, Sellers can act on unpaid orders, which violates capture-before-fulfilment.
- Event names and consumers change depending on whether `seller_po.created` is emitted at order creation or after capture.
- Inventory reservation is already required at quote/order time; PO timing must not create a second reservation path.

**Dependencies**

- CONF-02: parent-order `PAYMENT_PENDING` / `CONFIRMED` timing.
- CONF-03: Seller PO states `CREATED`, `SENT_TO_SELLER` / `PENDING_SELLER`.
- CONF-04: Seller PO route names.

**Recommended canonical definition**

1. In the parent-order creation transaction, persist one Seller PO per Seller grouping, with immutable line snapshots, in state `CREATED`.
2. Do not expose those POs to Seller APIs, Seller notifications or Seller actions while payment is not verified captured.
3. After verified `payment.captured`, transition each PO to `SENT_TO_SELLER`, notify the Seller, and allow accept/reject.
4. Emit `seller_po.created` when the PO record is persisted. Emit the Seller-facing “PO available” notification only after capture.
5. If payment fails or expires, cancel or expire the unpaid PO records through a guarded command; do not leave them Seller-actionable.

**Why this is recommended**

- §10.1 and §19.6 need PO allocation records at parent-order creation so a multi-Seller order has a durable Seller split before payment.
- §10.3, Functional Spec §5.6 and §11, and the capture-before-fulfilment invariant all require that Sellers do not receive or act on unpaid POs.
- The split between persistence and Seller visibility preserves both texts without letting Sellers fulfil unpaid orders.

**Why the alternatives should not be selected**

- Creating POs only after capture leaves the parent order without Seller allocation records during `PAYMENT_PENDING`, which weakens uniqueness, snapshots and Admin unpaid-order inspection.
- Creating POs before capture and immediately sending them to Sellers violates confirmed capture-before-fulfilment and Functional Spec notification rules.
- Treating §10.3 as the only creation moment ignores §10.1 and §19.7.

**Documents, schemas, APIs and code areas to update after approval**

- `docs/FINAL_LLD_v1.3.md` §§10.1, 10.2, 10.3, 12.3, 19.7
- `docs/PRODUCT_REQUIREMENTS_v1.0.md` §9.3
- `docs/DECISION_LOG.md` CONF-01
- Future OpenAPI Seller PO list/detail contracts
- Future order, procurement, notification and outbox implementation
- Future tests for unpaid PO invisibility and post-capture Seller notification

**Decision type**

Engineering decision for persistence versus activation. Product confirmation is required only to reaffirm the already documented rule that Sellers see and act on POs only after verified capture.

---

### CONF-02 — Parent-order state names

**Conflicting references**

- LLD §11.1: `CREATED -> PAYMENT_PENDING -> CONFIRMED -> PROCUREMENT_IN_PROGRESS -> FULFILMENT_IN_PROGRESS -> PARTIALLY_SHIPPED/IN_TRANSIT -> DELIVERED_PENDING_ACCEPTANCE -> COMPLETED`. Exceptions: `CANCELLED`, `DELIVERY_EXCEPTION`, `REFUND_PENDING -> REFUNDED`.
- LLD §19.4: `DRAFT → QUOTED → PAYMENT_PENDING → CONFIRMED → IN_FULFILMENT → PARTIALLY_FULFILLED → COMPLETED`; exceptions `CANCEL_REQUESTED`, `CANCELLED`, `PAYMENT_UNKNOWN`, `EXCEPTION`. Parent state is derived from child POs/shipments where stated.

**What differs**

The two machines use different start states, different fulfilment names, and different exception sets. §19.4 puts `DRAFT` and `QUOTED` on the parent order. §11.1 starts at `CREATED` and includes `DELIVERED_PENDING_ACCEPTANCE`, which §19.4 omits. §19.4 includes `PAYMENT_UNKNOWN` and `CANCEL_REQUESTED`, which §11.1 omits.

**Implementation consequences**

- Order APIs, Admin filters, Buyer timelines, reports and tests cannot use two enum sets.
- Dropping `DELIVERED_PENDING_ACCEPTANCE` would hide the OBD acceptance wait that launch fulfilment requires.
- Putting `QUOTED` on the parent order conflicts with module ownership: Checkout owns quotes; Orders owns the Buyer order (LLD §5.2).
- Payment unknown must remain visible without collapsing into failed or confirmed.

**Dependencies**

- CONF-01: when POs exist relative to `PAYMENT_PENDING` / `CONFIRMED`.
- CONF-03: PO, shipment and OBD child states from which parent state is derived.
- METRIC-01 and reporting date bases depend on named order states, but do not decide those names.

**Recommended canonical definition**

Parent-order states:

`CREATED -> PAYMENT_PENDING -> CONFIRMED -> PROCUREMENT_IN_PROGRESS -> FULFILMENT_IN_PROGRESS -> PARTIALLY_SHIPPED -> DELIVERED_PENDING_ACCEPTANCE -> COMPLETED`

Additional states:

- `PAYMENT_UNKNOWN` while capture is unreconciled
- `CANCEL_REQUESTED` then `CANCELLED` for authorized pre-dispatch cancellation
- `DELIVERY_EXCEPTION` / `EXCEPTION`
- `REFUND_PENDING -> REFUNDED` after full refund processed and reconciled

Rules:

- Quote `DRAFT` / `QUOTED` remain Checkout quote states, not parent-order states.
- Order does not own payment state.
- Parent fulfilment state is derived from child PO/shipment/OBD outcomes where §19.4 requires derivation.
- `COMPLETED` waits for all applicable shipment/OBD outcomes or an authorized exception.

**Why this is recommended**

- Checkout/Orders module ownership keeps quote lifecycle out of the parent-order aggregate.
- §11.1 preserves the OBD acceptance wait.
- §19.4 contributes `PAYMENT_UNKNOWN`, `CANCEL_REQUESTED` and derived parent state, which match confirmed payment-unknown and cancellation invariants.

**Why the alternatives should not be selected**

- §19.4 alone drops `DELIVERED_PENDING_ACCEPTANCE` and mixes quote states into the order aggregate.
- §11.1 alone drops `PAYMENT_UNKNOWN` and `CANCEL_REQUESTED`, which are needed for unknown capture and governed cancellation.
- Implementing both machines would create duplicate public statuses.

**Documents, schemas, APIs and code areas to update after approval**

- `docs/FINAL_LLD_v1.3.md` §§11.1 and 19.4
- Functional Spec order-status wording in §§4.6 and 10
- Future order enums, OpenAPI status fields, Admin filters, Buyer timeline, reports
- Future state-transition tests

**Decision type**

Engineering decision. Display labels may later be localized, but the canonical stored state names need one approved set.

---

### CONF-03 — Related aggregate state-machine names

**Conflicting references**

| Aggregate | LLD §11 | LLD §19.4 or later detail |
|---|---|---|
| Payment | §11.2 short path; §11.9 detailed PaymentIntent machine including `PROVIDER_ORDER_PENDING`, `PROVIDER_ORDER_UNKNOWN`, `CAPTURE_PENDING`, `CAPTURE_UNKNOWN`, `VOID_*`, `EXPIRED` | §19.4 summary: `PROVIDER_ORDER_CREATED`, `CAPTURE_PENDING`, `UNKNOWN → RECONCILING` |
| Shipment / OBD | §11.3 combined shipment/OBD path ending `DELIVERED_ACCEPTED` | §19.4 separates Shipment and OBD; shipment uses `BOOKING_PENDING`, `BOOKED`, `OBD_STARTED`, `RETURN_PENDING → RETURNED` |
| Seller PO | §11.5 `CREATED -> SENT_TO_SELLER -> ACCEPTED \| REJECTED -> PACKING -> DISPATCH_READY -> DISPATCHED -> FULFILLED` | §19.4 `CREATED → PENDING_SELLER → ACCEPTED or REJECTED → PACKING → READY_FOR_DISPATCH → DISPATCHED → FULFILLED_OBD → CLOSED` |
| Payable | §11.6 includes payout-like `SUBMITTED -> QUEUED/PROCESSING -> PAID` | §19.4 `NOT_ELIGIBLE → CALCULATED → HELD or ELIGIBLE → RESERVED_FOR_PAYOUT → PARTIALLY_PAID/PAID` |
| Payout | §11.6 `PENDING_APPROVAL -> APPROVED -> SUBMISSION_PENDING -> SUBMITTED \| SUBMISSION_UNKNOWN -> QUEUED/PROCESSING -> PAID` | §19.4 `DRAFT → PROPOSED → MAKER_SUBMITTED → CHECKER_APPROVED → PROVIDER_SUBMITTED → PROCESSING → PAID` |
| Refund | §11.7 short path; §11.10 detailed path with `SUBMISSION_PENDING`, `SUBMISSION_UNKNOWN`, `RETRY_REVIEW` | §19.4 `REQUESTED → PROPOSED → APPROVAL_PENDING → APPROVED → SUBMISSION_PENDING → SUBMITTED → PROCESSING → PROCESSED` |
| Complaint | §11.7 `SUBMITTED -> UNDER_REVIEW -> EVIDENCE_REQUESTED -> APPROVED \| REJECTED` plus exchange continuation | §19.4 `OPEN → TRIAGED → EVIDENCE_PENDING → SELLER_RESPONSE_PENDING → DECISION_PENDING → REPLACEMENT_PENDING or REFUND_PENDING → RESOLVED → CLOSED` |

**What differs**

The same aggregates have two vocabularies. Some §19.4 rows are summaries. Some §11 rows omit maker/checker or unknown-outcome states. Some §19.4 rows omit unknown/reconciliation states that §11.9 and §11.10 require.

**Implementation consequences**

- Enums, OpenAPI, Admin queues, Seller apps, workers and tests need one name per state.
- Payment unknown/void/expiry cannot be dropped.
- Payable and payout must remain separate aggregates.
- OBD acceptance must remain evidence-gated, whether OBD is a shipment substate or a separate session aggregate.
- Refund retry must preserve prior attempts.

**Dependencies**

- CONF-01 for Seller PO `CREATED` versus `SENT_TO_SELLER`.
- CONF-02 for parent-order derivation from child states.
- CONF-04 for route names that expose these states.
- DEC-02 / P-03 / P-04 remain PENDING for live provider semantics; state names can still be chosen for internal modelling.

**Recommended canonical definition**

Use one machine per aggregate. Prefer the more complete existing LLD machine, then add missing confirmed control states from the other section.

1. **PaymentIntent:** use §11.9 as canonical, including `PROVIDER_ORDER_PENDING`, `PROVIDER_ORDER_UNKNOWN`, `CAPTURE_PENDING`, `CAPTURE_UNKNOWN`, `CAPTURE_FAILED`, `VOID_PENDING`, `VOID_UNKNOWN`, `VOIDED`, `FAILED`, `EXPIRED`, `CAPTURED`, refund follow-on states. Treat §19.4 `PROVIDER_ORDER_CREATED` as the same state as `PROVIDER_ORDER_PENDING` after provider-order confirmation, and keep `UNKNOWN` / reconciliation. Do not use the short §11.2 list as the implementation enum.
2. **Shipment:** `BOOKING_PENDING -> BOOKED -> PICKUP_PENDING -> PICKED_UP -> IN_TRANSIT -> OUT_FOR_DELIVERY -> OBD_IN_PROGRESS -> DELIVERED_ACCEPTED`, with `REFUSED`, `DELIVERY_FAILED` / `DELIVERY_EXCEPTION`, `RETURN_PENDING -> RETURNED` / `RETURN_TO_ORIGIN`, `CANCELLED`.
3. **OBD session:** separate aggregate from §19.4: `NOT_STARTED -> STARTED -> OTP_VERIFIED -> ACCEPTED`, with `REFUSED`, `EVIDENCE_REJECTED`, `EXPIRED`, `EXCEPTION`. Shipment `DELIVERED_ACCEPTED` still requires signed OBD evidence.
4. **Seller PO:** `CREATED -> SENT_TO_SELLER -> ACCEPTED | REJECTED -> PACKING -> DISPATCH_READY -> DISPATCHED -> FULFILLED_OBD -> CLOSED`, with `EXCEPTION` / `CANCELLED`. `SENT_TO_SELLER` occurs only after verified capture, per CONF-01 recommendation. Treat §19.4 `PENDING_SELLER` and `READY_FOR_DISPATCH` as the same states as `SENT_TO_SELLER` and `DISPATCH_READY`.
5. **Payable:** use §19.4 payable machine. Do not copy payout submission states onto payable.
6. **Payout:** `DRAFT -> PROPOSED -> MAKER_SUBMITTED -> CHECKER_APPROVED -> SUBMISSION_PENDING -> PROVIDER_SUBMITTED | SUBMISSION_UNKNOWN -> PROCESSING -> PAID | FAILED | REVERSED | CANCELLED`. Keep `QUEUED` / `PROCESSING` distinct from `PAID`.
7. **Refund:** `REQUESTED -> PROPOSED -> APPROVAL_PENDING -> APPROVED -> SUBMISSION_PENDING -> SUBMITTED | SUBMISSION_UNKNOWN -> PROCESSING -> PROCESSED | FAILED -> RETRY_REVIEW`, plus `REJECTED` and `REVERSED`. Preserve every attempt.
8. **Complaint / replacement:** use §19.4 case machine, and retain §11.7 `REVERSE_PICKUP -> REPLACEMENT_DISPATCHED` as replacement-fulfilment continuation states.

**Why this is recommended**

- §11.9 and §11.10 are the detailed unknown-outcome machines required by payment and refund invariants.
- §19.4 correctly separates payable from payout and OBD session from shipment, and adds maker/checker payout states.
- Using one mapped vocabulary avoids dual enums.

**Why the alternatives should not be selected**

- §19.4 alone is a summary and drops payment unknown/void/expiry detail and refund `SUBMISSION_UNKNOWN` / `RETRY_REVIEW`.
- §11 alone mixes payable with payout submission and folds OBD into shipment, which weakens evidence and maker/checker modelling.
- Implementing both name sets would make APIs and reports inconsistent.

**Documents, schemas, APIs and code areas to update after approval**

- `docs/FINAL_LLD_v1.3.md` §§11.2–11.7, 11.9, 11.10, 19.4
- Functional Spec status lists in §§4.6, 4.8, 5.6, 7.5, 7.6
- Future enums, OpenAPI, workers, Admin queues, acceptance tests

**Decision type**

Engineering decision. Provider-specific live status mapping remains PENDING under DEC-02 and related provider gates.

---

### CONF-04 — Public API route names

**Conflicting references**

- LLD §9.3 summary: `POST /orders/{orderId}/payment-intents`; `GET /sellers/me/purchase-orders`; `POST /seller/purchase-orders/{poId}/accept|reject|packed|dispatch-ready`; `POST /webhooks/razorpay/payments`; `POST /webhooks/razorpayx/payouts`; `POST /webhooks/delivery/{provider}`; `POST /webhooks/av/{provider}`. §9.3 also says the list is a summary and does not replace the complete HLD Section 9 catalogue.
- LLD §10.2: `POST payment-intents`.
- LLD §19.5 illustrative paths: `POST /orders/{orderId}/payment-attempts`; `GET /seller/pos`; `POST /seller/pos/{poId}/accept|reject|ready-to-dispatch`; `POST /webhooks/razorpay`; `POST /webhooks/razorpayx`; `POST /webhooks/carriers/{providerCode}`; `POST /webhooks/agora`.
- §9.3 itself is internally uneven: list uses `/sellers/me/purchase-orders`, commands use `/seller/purchase-orders/{poId}/...`.

**What differs**

Payment creation, Seller PO collection, PO commands and webhook paths use different nouns and prefixes. Neither list claims to be the complete executable catalogue.

**Implementation consequences**

- OpenAPI, generated clients, gateway routes, webhook secrets and authorization tests need one path per operation.
- Dual live routes would split idempotency scope, logs and client implementations.
- Webhook path shape affects provider configuration, but does not prove provider capability.

**Dependencies**

- CONF-03: PaymentIntent versus payment-attempt naming.
- CONF-09: error envelope on every route.
- CONF-05: pagination on list routes.
- P-18 remains the later completeness gate for the full OpenAPI artifact.

**Recommended canonical definition**

Use one resource-oriented path per operation:

- `POST /api/v1/orders/{orderId}/payment-intents`
- `GET /api/v1/sellers/me/purchase-orders`
- `GET /api/v1/sellers/me/purchase-orders/{poId}`
- `POST /api/v1/sellers/me/purchase-orders/{poId}/accept`
- `POST /api/v1/sellers/me/purchase-orders/{poId}/reject`
- `POST /api/v1/sellers/me/purchase-orders/{poId}/packed`
- `POST /api/v1/sellers/me/purchase-orders/{poId}/dispatch-ready`
- `POST /api/v1/webhooks/razorpay/payments`
- `POST /api/v1/webhooks/razorpayx/payouts`
- `POST /api/v1/webhooks/carriers/{providerCode}`
- `POST /api/v1/webhooks/agora`

Rules:

- Do not publish aliases.
- Keep `/sellers/me/...` for Seller-owned resources, matching the rest of §9.3.
- Use `payment-intents` because the LLD aggregate is PaymentIntent (§9.6, §11.9). Payment attempts remain an internal child record.
- Use provider-specific webhook paths so payment and payout secrets stay isolated.
- Use `/webhooks/carriers/{providerCode}` and `/webhooks/agora` because those names identify the actual launch adapters better than generic `delivery` / `av`.
- OpenAPI remains the executable source after approval. This list is still not the complete route catalogue.

**Why this is recommended**

- PaymentIntent is the named aggregate in the payment design.
- `/sellers/me/...` matches existing Seller profile, onboarding and product routes.
- Provider-specific webhook paths support isolated signature verification.

**Why the alternatives should not be selected**

- `/payment-attempts` conflicts with the PaymentIntent aggregate name used by capture and unknown-outcome design.
- `/seller/pos` is abbreviated and inconsistent with `/sellers/me/...`.
- Generic `/webhooks/razorpay` combines collection and payout concerns that the LLD otherwise separates.
- Publishing both path sets would create a dual public contract.

**Documents, schemas, APIs and code areas to update after approval**

- `docs/FINAL_LLD_v1.3.md` §§9.3, 10.2, 19.5, Appendix B
- `contracts/openapi.yaml` when route groups are added
- Future NestJS controllers, generated clients, gateway config, webhook adapters
- `docs/API_CONTRACT_GUIDE.md` if it later lists example paths

**Decision type**

Engineering decision. Live webhook URLs still require later provider configuration; that does not approve provider capability.

---

### CONF-05 — Pagination defaults

**Conflicting references**

- LLD §9.1: Buyer/Seller default 25, maximum 100; Admin default 50, maximum 200. Cursor is opaque and HMAC-signed.
- LLD §19.5: `limit` default 20, max 100, configurable; cursor pagination; no offset pagination for financial/operational queues.

**What differs**

Default and maximum page sizes differ. §9.1 distinguishes Buyer/Seller from Admin. §19.5 uses one default and a lower maximum, and does not restate the Admin 50/200 sizes.

**Implementation consequences**

- List APIs, OpenAPI `limit` parameters, Admin tables and mobile infinite lists need one default and maximum.
- A single max of 100 would cap Admin operational queues below the §9.1 Admin maximum.
- Cursor pagination itself is not in conflict and remains required.

**Dependencies**

- CONF-04: list route names.
- CONF-08: Admin queue screens that consume list APIs.

**Recommended canonical definition**

- Cursor pagination only for mutable or high-volume collections.
- Buyer/Seller: default 25, maximum 100.
- Admin: default 50, maximum 200.
- `limit` remains configurable within those maxima.
- Offset pagination remains forbidden for financial and operational queues.
- Cursors stay bound to actor, tenant, filter and sort.

**Why this is recommended**

- §9.1 is the canonical conventions table and already distinguishes Admin operational queues from Buyer/Seller lists.
- Admin finance, verification and fulfilment queues are denser and benefit from the documented Admin default and maximum.
- “Configurable” in §19.5 can be retained as the implementation mechanism without adopting 20/100 as the public default.

**Why the alternatives should not be selected**

- §19.5 20/100 drops the Admin distinction and lowers the Admin maximum without a stated operational reason.
- Publishing both defaults would make clients and tests inconsistent.

**Documents, schemas, APIs and code areas to update after approval**

- `docs/FINAL_LLD_v1.3.md` §§9.1 and 19.5
- `docs/API_CONTRACT_GUIDE.md`
- Future OpenAPI list parameters
- Future Admin and mobile list clients
- Future pagination contract tests

**Decision type**

Engineering decision. Product may later request different UX page sizes through an ADR; that is not required to choose one documented default now.

---

### CONF-08 — Admin information-architecture labels

**Conflicting references**

- LLD §4.3 nine screens: Operations Dashboard; Buyer Management; Seller Management; Catalogue Moderation; Order & Fulfilment; Finance; Cases & Calls; Audit & Security; Platform Operations.
- LLD §4.8 screen contracts use the §4.3 capability set, plus compliance queue, document viewer, collections, refund, payable, payout and beneficiary screens.
- LLD §19.14 Admin pages: Overview; Buyers; Sellers & Verification; Products & Catalogue; Orders & Fulfilment; Finance; Calls & Support; Reports; Risk / Access / Settings.
- Functional Spec §6 uses the §19.14 labels, with Reports & Analytics and Risk, Access & Settings.

**What differs**

The capability set is largely the same, but the top-level labels and grouping differ. §4.3 has no Reports area and keeps Audit/Security and Platform Operations as separate top-level screens. §19.14 / Functional Spec add Reports and fold audit, access and platform operations into Risk, Access & Settings. Cases sit with Calls in §4.3, and with Orders and Calls/Support in the Functional Spec.

**Implementation consequences**

- Admin navigation, BFF route groups, permission-aware menus and Playwright flows need one IA.
- Dropping Reports, Audit or Platform Operations would violate launch Admin requirements.
- Labels are user-facing product language, not only an engineering enum.

**Dependencies**

- CONF-05: Admin list page sizes.
- CONF-02 / CONF-03: status filters shown in Orders, Finance and Cases.
- AUTH-01 and §4.2 roles remain authoritative regardless of labels.
- METRIC-01 remains PENDING for KPI formulas shown on Overview/Reports.

**Recommended canonical definition**

Use these nine navigation labels from Functional Spec §6 and LLD §19.14:

1. Overview
2. Buyers
3. Sellers & Verification
4. Products & Catalogue
5. Orders & Fulfilment
6. Finance
7. Calls & Support
8. Reports & Analytics
9. Risk, Access & Settings

Mandatory capability mapping:

- §4.3 Operations Dashboard maps to Overview.
- §4.3 Cases map to Orders & Fulfilment and Calls & Support, without dropping case assignment or SLA queues.
- §4.3 Audit & Security and Platform Operations map into Risk, Access & Settings, and remain separately permissioned.
- §4.8 field, masking, action and audit contracts remain authoritative for every screen, regardless of navigation label.
- Reports remain a first-class area because §19.14 and Functional Spec require versioned metric definitions and exports.

**Why this is recommended**

- Functional Spec controls product behaviour and Admin navigation where it does not remove LLD security or finance capabilities.
- §19.14 already uses the same page names as the Functional Spec and includes Reports.
- Mapping, rather than deleting, preserves §4.8 controls.

**Why the alternatives should not be selected**

- §4.3 labels alone omit a Reports top-level area required by §19.14 and Functional Spec §7.8.
- Using §4.3 and §19.14 labels together would duplicate Admin navigation.
- Treating labels as unimportant would leave Admin IA unresolved for later UI work.

**Documents, schemas, APIs and code areas to update after approval**

- `docs/FINAL_LLD_v1.3.md` §§4.3 and 19.14, with a mapping table to §4.8
- `docs/PRODUCT_REQUIREMENTS_v1.0.md` §6
- `docs/FRONTEND_IMPLEMENTATION_ORDER.md` Admin stage
- Future Admin BFF routes, navigation, permission menus and Playwright tests

**Decision type**

Requires stakeholder / product confirmation. Engineering can preserve permissions and field contracts either way, but the user-facing labels and grouping are a product decision.

---

### CONF-09 — Public error envelope

**Conflicting references**

- LLD §9.1: errors include stable machine code, class, safe message, retryable flag, field errors and request ID.
- LLD §9.2 error example: `{ "error": { "code", "class", "message", "retryable", "fieldErrors" }, "meta": { "requestId" } }`.
- LLD §9.8: RFC 7807-compatible `application/problem+json` with `type`, `title`, `status`, `detail`, `instance`, `code`, `errorClass`, `retryable`, `fieldErrors`, `requestId`, `correlationId`, `traceId`.
- LLD §19.5: error envelope must include stable `error.code`, `class`, safe `message`, `retryable`, `fieldErrors` and `meta.requestId`.
- LLD §20.7: “Existing stable error envelope / RFC 7807-compatible problem details”.
- LLD G-17 and V-05: RFC 7807 problem+json was added as a gap closure.
- Success envelope in §9.2 and §19.5 is not in conflict: `data` plus `meta.requestId` and `meta.serverTime`.

**What differs**

Success responses are consistent. Error responses are defined both as a custom `{ error, meta }` object and as RFC 7807 problem details. Field name `class` versus `errorClass` also differs.

**Implementation consequences**

- Mobile, Admin BFF, OpenAPI error schemas and generated clients need one error body and content type.
- Dual envelopes would break client error handling and contract tests.
- Required safe fields still apply whichever envelope is chosen: stable code, safe message, retryable flag, request ID, no secrets or stack traces.

**Dependencies**

- CONF-04: every public route returns this envelope.
- CONF-06 is already resolved for `Idempotency-Key` format; idempotency conflicts still need the chosen error envelope.
- P-18 OpenAPI completeness depends on this choice.

**Recommended canonical definition**

- Success: keep §9.2 / §19.5 `{ data, meta.requestId, meta.serverTime }`.
- Error: use §9.8 RFC 7807 `application/problem+json`.
- Required platform fields: `code`, `errorClass`, `retryable`, `fieldErrors`, `requestId`, `correlationId`, `traceId`.
- Map §9.1 / §9.2 `class` to `errorClass`.
- Keep the §9.8 HTTP status catalogue and stable error codes listed in §19.5.
- Return `X-Request-Id` and `X-Correlation-Id`. Include `Retry-After` when rate-limited.

**Why this is recommended**

- G-17 and V-05 record RFC 7807 as the later API-standard closure.
- §9.8 is the only section that specifies content type, status mapping and trace propagation together.
- The §9.1 required error fields can all be carried as problem+json extensions.

**Why the alternatives should not be selected**

- The §9.2 custom error object predates the G-17 RFC 7807 closure and is restated by §19.5 without withdrawing §9.8.
- §20.7 lists both forms and does not choose; leaving both in force would keep the contradiction.
- A custom envelope would force every client to special-case a non-standard error type after the LLD already added problem+json.

**Documents, schemas, APIs and code areas to update after approval**

- `docs/FINAL_LLD_v1.3.md` §§9.1, 9.2, 9.8, 19.5, 20.7
- `docs/API_CONTRACT_GUIDE.md`
- `contracts/openapi.yaml` error responses
- Future NestJS exception filters, mobile/Admin clients, contract tests

**Decision type**

Engineering decision.

## 4. Recommended canonical definitions

| ID | Recommended canonical definition | Approval needed |
|---|---|---|
| CONF-01 | Persist Seller POs with the parent order in `CREATED`; hide from Sellers until verified capture; then `SENT_TO_SELLER` and notify | Yes |
| CONF-02 | Parent order uses the merged machine in §3 CONF-02; quote states stay in Checkout | Yes |
| CONF-03 | One mapped machine per aggregate, using the more complete existing LLD states | Yes |
| CONF-04 | `/payment-intents`, `/sellers/me/purchase-orders`, provider-specific webhook paths; no aliases | Yes |
| CONF-05 | Buyer/Seller 25/100; Admin 50/200; cursor pagination | Yes |
| CONF-08 | Functional Spec / §19.14 navigation labels, with §4.8 contracts preserved | Yes, product confirmation |
| CONF-09 | RFC 7807 problem+json errors; §9.2 success envelope unchanged | Yes |

Until approval, implementation must continue to treat these seven items as PENDING.

## 5. Cross-conflict dependencies

```text
CONF-01 PO persistence/visibility
  -> CONF-02 parent PAYMENT_PENDING / CONFIRMED
  -> CONF-03 PO CREATED / SENT_TO_SELLER
  -> CONF-04 Seller PO routes

CONF-02 parent-order states
  -> CONF-03 child PO / shipment / OBD / payment states
  -> CONF-08 Admin order filters

CONF-03 aggregate state names
  -> CONF-04 route payloads
  -> CONF-09 error codes for illegal transitions

CONF-04 route names
  -> CONF-05 list pagination
  -> CONF-09 error envelope
  -> P-18 OpenAPI completeness

CONF-08 Admin labels
  -> CONF-05 Admin list sizes
  -> METRIC-01 Overview/Reports formulas remain PENDING
```

Recommended approval order:

1. CONF-09 error envelope
2. CONF-05 pagination defaults
3. CONF-04 route names
4. CONF-01 PO timing
5. CONF-03 child state machines
6. CONF-02 parent-order states
7. CONF-08 Admin labels

CONF-08 can be approved independently of the API items, but Admin screens should not be built against two label sets.

## 6. Impact analysis

| Area | Impact if recommendations are later approved | Impact if left unresolved |
|---|---|---|
| LLD | Targeted corrections to the cited sections; ADR required | Canonical design remains contradictory |
| Functional Spec | PO workflow, order statuses, Admin IA notes | Product text continues to point at unresolved conflicts |
| OpenAPI / clients | One path, error and pagination contract | P-18 cannot complete cleanly |
| Database / enums | One state vocabulary and PO creation transaction | Later migrations would encode a guessed machine |
| Admin / mobile | One IA, status labels and error handling | UI work would fork |
| Tests | Acceptance cases can name one expected state, path and error body | Contract tests cannot be authoritative |
| M1 platform | No change required | No change required |
| M2+ | Still not started; should wait for approved state/API names where those names are needed | Starting later slices would force a silent choice |

No current M1 runtime code implements these business routes or state machines. The immediate impact is documentary and contractual.

## 7. Decisions requiring explicit approval

### 7.1 Reconciliation approvals

All seven items were approved on 23 December 2026:

1. CONF-01 persist-then-activate Seller PO timing — approved.
2. CONF-02 parent-order state machine — approved.
3. CONF-03 per-aggregate state machines — approved.
4. CONF-04 public route names — approved.
5. CONF-05 pagination defaults — approved.
6. CONF-08 Admin navigation labels — approved.
7. CONF-09 RFC 7807 error envelope — approved.

### 7.2 Business and provider decisions that remain PENDING

These were inspected and are not converted to confirmed decisions by this proposal:

| ID | Status | Why it stays pending |
|---|---|---|
| PRICE-10 | PENDING | Whether Finance later approves a commission distinct from markup is a Finance decision. Distinct commission remains disabled. |
| METRIC-01 | PENDING | Exact approved GMV formula, including discount treatment, is a Finance metric decision. GMV is still not captured collection. |
| PRICE-07 | PENDING | Approved markup values, stacking, rounding and discount funding are not signed. |
| DEC-01 | PENDING | Legal operating model, seller-of-record, invoice issuer and funds flow are unsigned. |
| DEC-02 | PENDING | Live Razorpay PG / RazorpayX capability is unproven. Route remains excluded. |
| DEC-03 | PENDING | ₹15 lakh cap still needs written provider confirmation. |
| DEC-04 .. DEC-10 | PENDING | Buyer GSTIN, Seller documents, publication policy, replacement policy, OBD coverage, call policy, net-profit inputs. |
| TAX-01 .. TAX-03 | PENDING | Tax map, TCS and IRP/GSP are unsigned. |
| PRICE-08 | PENDING | Delivery charge source and carrier rate rules are unsigned. |
| LEDGER-02 | PENDING | Chart of accounts and recognition policy are unsigned. |
| PAYOUT-02, PAYOUT-03 | PENDING | Payable cooling and beneficiary-change hold periods are unconfirmed. |
| REF-04 | PENDING | Refund allocation policy is unsigned. |
| AUTH-05, AUTH-06 | PENDING | Approval thresholds and mandatory compliance fields are unsigned. |
| PRIV-01 | PENDING | Retention and deletion periods are unsigned. |
| PRV-03 .. PRV-07 | PENDING | SMS/DLT, PCI scope, Agora, email/push and scanner evidence are incomplete. |
| GATE-01 .. GATE-03 | PENDING | Table C mapping and production security/ops evidence are incomplete. |
| OPS-01 | PENDING | Operating model and staffing are unsigned. |
| P-01 .. P-22 | PENDING | Production gates remain unevidenced. |

OTP-00, IDEM-01, PRICE-04, PRICE-05, PRICE-06, DEC-02-DESIGN, DEC-03-DESIGN and the other provisional items remain PROVISIONAL. This proposal does not promote them.

## 8. Final reconciliation checklist

Approvals were given on 23 December 2026. Application status:

- [x] Record each approved CONF decision in `docs/DECISION_LOG.md`.
- [x] Create `docs/decisions/` ADRs for the LLD corrections.
- [x] Update `docs/FINAL_LLD_v1.3.md` after approval, with a revision note.
- [x] Align Functional Spec, API guide, OpenAPI and event/docs that mention the approved names.
- [x] Keep PRICE-10, METRIC-01 and all other business/provider items PENDING.
- [x] Re-audit M0-08: no contradictory duplicate specs. Live specs no longer publish both sides of CONF-01 through CONF-05, CONF-08 or CONF-09.
- [x] Update `docs/PROJECT_PROGRESS_TRACKER.md` after that re-audit.
- [x] Mark M0 complete only after M0-08 is actually satisfied. Live launch remains separately blocked.
- [x] Do not start M2 as part of this reconciliation.
- [x] Do not modify M1 infrastructure unless a genuine platform defect is found.

## 9. What this document does not do

- It does not approve PRICE-10, METRIC-01, or any business, legal, tax or provider decision.
- It does not start M2.
- It does not approve live payments, invoices, refunds, payouts, OBD or provider integrations.
- Historical quotes of withdrawn names remain in this analysis as evidence of the former contradictions.
