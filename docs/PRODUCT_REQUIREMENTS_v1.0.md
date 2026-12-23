---
title: "SABKUCH WHOLESALER"
subtitle: "Product Functional Feature Specification"
author: "SabKuch Product and Engineering"
date: "23 December 2026"
---

\newpage

## Document control

| Field | Value |
|---|---|
| Document ID | SKW-FS-001 |
| Version | 1.0 |
| Date | 23 December 2026 |
| Status | Consolidated engineering baseline; stakeholder, Finance and Legal sign-off required for identified open decisions. |
| Audience | Product owner, stakeholder, engineering, design, QA, operations, Finance and compliance. |

## Contents

1. Document purpose and product overview  
2. Product decisions and unresolved items  
3. Shared identity, roles and data rules  
4. Buyer mobile application  
5. Seller mobile application  
6. Admin Web Portal information architecture  
7. Admin portal detailed page requirements  
8. Admin roles and access boundaries  
9. Shared end-to-end workflows  
10. KPI definitions and dashboard calculation rules  
11. Notifications and event ownership  
12. Security, privacy and operational requirements  
13. Release priority  
14. Acceptance criteria  
15. Final gaps to close before sign-off  
16. External references and implementation notes

---

## Document purpose

This document consolidates the user-facing features and operating workflows for SabKuch Wholesaler. It covers the single role-aware React Native application used by Buyers and Sellers, and the separate web-based Admin Portal. It is intended to be the functional baseline for UI/UX design, API contracts, database implementation, QA test cases and operational procedures.

It is aligned to Final HLD v1.0. Architecture, security and financial invariants are controlled by `docs/FINAL_LLD_v1.3.md`. This Functional Spec remains the product-behaviour source where it does not conflict with that LLD. Material remaining conflicts are recorded in `docs/DECISION_LOG.md` rather than silently retained. The earlier alignment statement to LLD v1.1 is superseded for architecture authority.

**Important:** This is a product and engineering specification, not a legal, tax, accounting or payment-provider approval. The financial operating model, merchant-of-record/invoice model, tax treatment, replacement policy and provider capabilities must be approved by the appropriate stakeholders before production activation.

## 1. Product overview

SabKuch Wholesaler is a business-to-business wholesale commerce platform connecting approved wholesalers/manufacturers with business Buyers such as retailers. Buyers discover products and buy wholesale quantities. Sellers onboard their businesses, manage catalogue offers and fulfil Seller-specific purchase orders. Admin teams operate onboarding, catalogue governance, fulfilment exceptions, calls, Finance, reporting and platform controls.

### 1.1 Applications and platform roles

| Surface | User | Primary purpose |
|---|---|---|
| React Native mobile app | Buyer | Discover wholesale products, manage business/delivery details, create orders, pay, track, request calls and raise eligible issues. |
| React Native mobile app | Seller | Complete business onboarding, manage shop/listings/stock, process Seller POs, prepare dispatches and view payables/payouts. |
| Next.js web portal | Admin | Operate the marketplace through permissioned workflows, dashboards, verification, catalogue moderation, orders, Finance, calls, cases, reports and access controls. |
| External provider interfaces | Payment and delivery providers | Process payment/payout and shipment events; platform backend remains the source of truth for business state. |

### 1.2 Confirmed engineering baseline

| Area | Current baseline |
|---|---|
| Buyer/Seller client | One React Native + TypeScript app; server-authorized role context and role-specific navigation. |
| Admin client | Separate Next.js + TypeScript web portal with independent Admin authentication. |
| Backend | NestJS + TypeScript modular monolith; API and worker processes from the same codebase. |
| Data and infrastructure | PostgreSQL as system of record; AWS Mumbai region as initial deployment; API Gateway/WAF/Cognito authorizer; Redis for cache/rate counters; SQS/DLQ/outbox; Meilisearch for search projection. |
| Orders | Multi-Seller cart is in scope. Create one Buyer parent order and Seller-specific procurement/fulfilment sub-orders (Seller POs) and shipments. |
| Dispatch | Supplier-direct dispatch for launch; no platform-owned warehouse/WMS. |
| Payments | Razorpay Payment Gateway for Buyer collection; RazorpayX Payouts for Supplier disbursement. Razorpay Route is not used at launch. |
| Delivery | Mandatory open-box delivery (OBD) for launch, subject to the carrier service being contracted and technically capable for the shipment. Buyer OTP plus authenticated carrier-agent confirmation is the acceptance evidence. |
| Calls | Agora RTC through a provider adapter; token-authenticated sessions. Recording is off by default. |
| Contact privacy | Buyer/Seller direct contact details remain masked. Carrier labels may carry shipment-required details; do not expose a Seller-side address book or unrestricted Buyer contact details. |
| Order ceiling | ₹15,00,000 maximum final payable amount per parent order, inclusive of taxes, delivery and fees after discounts, per the current HLD baseline. Provider/acquirer/payment-method support must be confirmed in writing. |

### 1.3 Scope boundaries at launch

Included: wholesale discovery, MOQ and price tiers, Buyer checkout, payment, Seller onboarding, listings, stock, Seller POs, supplier-direct fulfilment, tracking, OBD, controlled replacement/complaint workflows, payment and payout controls, calls, reports and Admin operations.

Excluded unless separately approved: platform warehouse/WMS, international commerce and foreign currency, BNPL/credit, wallet or stored value, RFQ/bidding, general self-service returns, automatic Razorpay Route split settlement, full ERP replacement, Seller-to-Buyer direct chat/contact, owned delivery fleet or dark stores, and instant/10-minute delivery promises.

## 2. Product decisions and unresolved items

| ID | Topic | Current treatment | Required owner / approval |
|---|---|---|---|
| DEC-01 | Admin acting as buyer/reseller versus marketplace/agent | An older business note described Admin buying from Seller and reselling to Buyer. The latest HLD/payment work package defines Razorpay PG collection and RazorpayX payouts, but the legal seller-of-record, contracting party, invoice issuer and exact funds-flow model must not be inferred from UI design. Do not encode an unapproved principal/agent model. | Client leadership, Finance, Legal, acquiring bank and Razorpay. |
| DEC-02 | Payment and payout structure | Razorpay PG + RazorpayX Payouts are the selected integration products; Razorpay Route is not used at launch. This does not by itself establish that the contemplated marketplace settlement/fund flow is approved. | Finance, Legal and provider. |
| DEC-03 | Order limit | ₹15 lakh final payable amount per parent order, inclusive of taxes/delivery/fees after discounts. Do not split one logical order to evade a cap. | Product/Finance/provider confirmation of method limits and underwriting. |
| DEC-04 | Buyer business verification | Buyer GSTIN/business verification requirement is not yet final. Collect only the minimum data required for the approved invoice/tax/compliance model. | Finance/Legal/Product. |
| DEC-05 | Seller documents | GST/PAN/business evidence and bank beneficiary details are required by the approved onboarding rules; FSSAI and other category licences are conditional based on seller activity/product category and jurisdiction. | Compliance/Legal. |
| DEC-06 | Product approval | Seller verification and product/listing moderation are separate. A verified Seller is not automatically entitled to publish every listing. | Product/Compliance. |
| DEC-07 | Replacement policy | General returns are excluded from the current buyer journey. Replacement/complaint eligibility, time window, reasons, evidence, partial replacement, reverse pickup, freight responsibility, refund path and SLAs require a written policy. | Client Operations/Legal/Finance. |
| DEC-08 | OBD coverage | OBD is mandatory in the product experience. Promise it only where the carrier supports the required service, PIN code, item and proof workflow. Unsupported serviceability must be blocked or handled by an explicitly approved exception process; do not silently mark normal delivery as OBD. | Operations/Delivery Partner. |
| DEC-09 | Call timing | Default intended slot is after payment and before Seller dispatch/handover to carrier. The exact eligible categories, reschedule rules and service SLA remain configurable. | Operations/Product. |
| DEC-10 | Dashboard profit | “Net profit” cannot be calculated reliably from order value, Seller payout and gateway fee alone. Define the accounting model and load operating/overhead costs before labelling a figure Net Profit. | Finance/accounting owner. |

## 3. Shared identity, roles and data rules

### 3.1 Account and role model

A user may have Buyer and Seller capabilities under a single authenticated identity only where role grants and onboarding rules permit. The server returns the authorized role context. The app must not trust a client-side role switch to grant permissions. If an account has both roles, present an explicit role switcher and preserve separate role-specific navigation/data boundaries.

Admin accounts are separate from consumer/seller accounts. Admin access is provisioned, scoped and revoked through Admin identity administration; it is not enabled by registering as a Buyer or Seller.

### 3.2 Common account data

| Data group | Fields | Rule |
|---|---|---|
| Identity | Internal user ID, display name, verified mobile number, optional email, account created date, last login, account status | Internal IDs are immutable; phone/email verification state is separate from the raw value. |
| Session/security | Authentication provider/subject, MFA/OTP events, session/device metadata, risk flags | Store minimum device/session information needed for security; do not expose tokens. |
| Preferences | Language/locale, notification preferences, consent/notice records | Record purpose, notice version and time where required. |
| Status | Active, restricted, blocked, deactivated/deletion-requested | Every Admin status change needs a reason and audit event. |

### 3.3 Data visibility and privacy baseline

- Buyer and Seller can access only their own profile, orders, listings, inventory, calls and financial records. Seller data must be isolated by Seller ID at the API/data layer.
- Buyer and Seller phone/email are masked from the other party. Do not leak them through product notes, order payloads, exports, notifications, analytics, file names, call links or logs.
- Admin screens show the minimum data necessary for the Admin role. Phone/email, full address, GST/PAN/FSSAI documents and bank data require purpose-based permission and access logging.
- Bank account numbers are masked in ordinary Admin and Seller views. Full values are restricted to the approved beneficiary-verification/payout execution path.
- KYC and business documents are private files. Uploads enter quarantine, are scanned, and only clean files become available to the authorized reviewer through short-lived access links.
- Never store raw card number, CVV, PIN, payment authentication secrets or provider API secrets in the application database or clients.

## 4. Buyer mobile application - functional specification

### 4.1 Registration, sign-in and account setup

1. Browse public categories and permitted product pages without signing in.
2. Register/sign in using verified mobile OTP. Email or additional sign-in methods are optional and require approval.
3. Create/update Buyer profile: full name, shop/business name, business type, email (optional), business address and relevant preferences.
4. Capture Buyer GSTIN or additional tax/business data only when required by the approved policy; do not require PAN by default without a documented purpose.
5. Manage active sessions, logout, recovery, notification preferences and account/deletion requests.
6. Explain why each sensitive field is collected and show the relevant privacy notice.

### 4.2 Buyer profile and address book

Buyer profile fields should include:

| Field | Requirement |
|---|---|
| Full name | Required for account/order identity. |
| Verified mobile | Required for OTP and order contact; masked in Seller views. |
| Email | Optional unless an approved invoice/notification requirement makes it necessary. |
| Business/shop name | Recommended for B2B profile; required only if business policy says so. |
| Business type | Configurable list (for example retailer, distributor, institution, other). |
| GSTIN | Conditional; validate format and verification state if collected. |
| Billing address | Captured where required for invoice/tax treatment. |
| Delivery addresses | Support multiple saved addresses and one default address. |
| Address fields | Recipient name, phone, address lines, locality, landmark (optional), PIN code, city, state and delivery instructions (optional). |

At checkout the Buyer selects the delivery address. The server validates required fields and carrier serviceability. Do not expose a general Seller-visible address book; shipment-scoped data is provided through the carrier/label workflow only.

### 4.3 Home, catalogue and product discovery

- Home screen with approved banners, featured products, categories, new/featured listings, recently viewed and repeat-purchase suggestions where data is available.
- Category/subcategory navigation, brand and collection pages.
- Search by product name, SKU, brand, Seller/shop name and supported keywords.
- Filters: category, brand, price range, MOQ, availability, seller, pack size and product attributes.
- Sort: relevance, price, popularity, newest and other explicitly approved criteria.
- Product cards show clear wholesale unit, pack size, MOQ, order multiple, tier-price cue, availability and Seller name/verification badge.
- Product detail page shows description, images, specifications, variants, UOM, pack size, MOQ, quantity increments, tier prices, stock/availability, Seller storefront and delivery/OBD eligibility where known.
- Seller storefront shows approved public shop profile and published products only. Never show private KYC, bank, personal contact or internal Seller notes.
- Wishlist/favourites, product share link, recently viewed and related products may be included. Search recommendations must not override published listing status or price rules.

### 4.4 Wholesale pricing, cart and quote

- Buyer selects variant/SKU and quantity; UI displays MOQ and permitted quantity multiples.
- Cart supports multiple Sellers. The platform creates one parent Buyer order and separate Seller POs/sub-orders for fulfilment.
- Display Seller-wise subtotal, line-level unit price, quantity, tax/charge breakdown, discount, delivery charge and final payable total.
- If price, stock, tax input or serviceability changes between cart and checkout, show the updated quote and require Buyer acknowledgement.
- The client submits SKU/offer references and quantity, not authoritative price, tax or total values. Backend recalculates and validates all amounts.
- Use a time-limited quote snapshot. Expired quotes must be recalculated before payment.
- Enforce inventory reservation atomically; prevent overselling and duplicate checkout submission.

### 4.5 Checkout and payment

1. Select or create delivery address and validate PIN-code serviceability.
2. Show the full checkout summary before payment, including taxes, delivery, fees, discounts, Seller-wise split and final payable amount.
3. Enforce the ₹15 lakh parent-order cap using the final payable definition approved in DEC-03.
4. Create the internal order and payment attempt server-side with local idempotency.
5. Launch the approved Razorpay Standard Checkout SDK using only server-returned public launch fields.
6. Treat mobile SDK success/error as a signal only. Backend signature verification, provider fetch/webhook evidence and captured state determine payment success.
7. Show clear states: payment pending/verification, successful, failed, expired or action required. Do not create a confirmed order solely from the client callback.
8. Support retry only after the previous attempt is definitively failed/terminal or reconciled; an unknown provider outcome must not cause blind duplicate payment creation.
9. Show payment receipt and order confirmation after backend confirmation.

### 4.6 Orders, shipment tracking and OBD

- Buyer order list with parent order number, date, value, Seller count, order/payment/fulfilment status and quick link to details.
- Order detail with Seller sub-orders, item quantities, price/tax snapshot, payment reference, invoice/receipt where approved, shipment information and timeline.
- Shipment timeline shows AWB/tracking, pickup, in-transit, out-for-delivery and exception events from the delivery partner.
- OBD is mandatory in the product flow. On delivery, the Buyer checks the eligible parcel contents/package under the carrier's OBD procedure. The Buyer provides an OTP to the authenticated carrier agent; the carrier must send a signed event containing the agent reference and OTP verification reference/outcome. Backend validates shipment, signature, sequence and evidence before marking `DELIVERED_ACCEPTED`.
- If Buyer refuses, delivery fails, evidence is missing or carrier API reports an exception, do not mark accepted/delivered. Create an operational case and retain the evidence/event history.
- Buyer sees the OBD outcome and the next permitted action. A refused shipment is not automatically treated as a product return or successful Seller payout.

### 4.7 Packaging inspection call and Seller consultation

- Buyer can request a platform-mediated audio/video call for an eligible paid order.
- Default operating window: after payment and before the Seller hands the shipment to the carrier.
- Buyer submits preferred date/time windows and a short reason/topic.
- Admin coordinates availability with Seller, proposes a slot and obtains Buyer/Seller confirmation.
- Show scheduled time, timezone (Asia/Kolkata by default), order reference, participants and join action.
- Call participants are Buyer, Seller and an Admin representative. Use short-lived, authenticated Agora session tokens; never expose personal phone numbers or direct contact details.
- Call history visible to Buyer includes scheduled/completed/cancelled/rescheduled state, duration and permitted outcome note.
- Recording remains off by default. Any future recording requires separate approval, clear notice/consent, retention schedule and access control.

### 4.8 Replacement, complaint and support

- Do not provide a general self-service “return any item” flow at launch.
- Buyer can raise an eligible replacement/complaint against an order or order line, with reason category, description, quantity affected and supporting photos/documents where required.
- Possible reason categories: damaged, wrong item, short quantity, missing item, quality issue, OBD/delivery discrepancy and other Admin-configured reason.
- Show policy-derived request window and required evidence before submission.
- Buyer can track status. Stored states follow the canonical case machine: `OPEN`, `TRIAGED`, `EVIDENCE_PENDING`, `SELLER_RESPONSE_PENDING`, `DECISION_PENDING`, `REPLACEMENT_PENDING` or `REFUND_PENDING`, `RESOLVED`, `CLOSED` or `REJECTED`. Replacement fulfilment may continue through `REVERSE_PICKUP` and `REPLACEMENT_DISPATCHED`.
- Admin may approve a replacement, reject with reason, request more evidence, arrange reverse pickup where supported, or route to refund review only under the approved policy.
- Replacement freight and refusal-cost responsibility must follow the approved written policy; never assume Admin always pays.
- Buyer can open a general account/order support ticket, track owner/status and receive updates.

### 4.9 Buyer notifications

In-app and push notifications (with SMS/email where approved) for OTP/security, profile or verification requests, payment state, order confirmation, Seller processing, shipment/AWB, tracking milestones, OBD delivery, call request/slot changes, replacement/case updates, refund status and important policy/security notices. Notification content must not disclose confidential KYC or full payment/bank data.

## 5. Seller mobile application - functional specification

### 5.1 Seller registration and verification application

Seller onboarding is a guided, save-and-resume application. Seller cannot publish products or accept orders until required checks are approved and eligibility is active.

| Step | Data / document | Rules |
|---|---|---|
| Account | Verified mobile, authorised user name, email if supplied | OTP-verified contact; multiple users/roles only if separately approved. |
| Business | Legal business name, trade/shop name, entity type, registration number if applicable, business description, business category | Entity type drives conditional compliance requirements. |
| Address | Registered address, operational/pickup address, PIN code, city, state, contact hours | Operational fields used only for Seller fulfilment and carrier booking. |
| Tax/business | GSTIN and GST certificate where required; PAN and applicable business proof | Validation method/provider is a dependency. Mask identifiers in ordinary views. |
| Category licences | FSSAI number/certificate and validity/expiry for applicable food business/activity; other category-specific licences only where approved rules require them | Never require FSSAI universally for every Seller. Keep rule version/evidence. |
| Beneficiary | Account holder name, bank name, account number, IFSC and verification evidence | Encrypted and access-restricted; show masked suffix to Seller/ordinary Admin. |
| Agreements | Seller terms, policies, declarations and versioned acceptance timestamp | Keep accepted document/version and user/time evidence. |

### 5.2 Onboarding status and correction loop

Supported statuses: `DRAFT`, `SUBMITTED`, `UNDER_REVIEW`, `CORRECTION_REQUESTED`, `APPROVED`, `REJECTED`, `SUSPENDED`, `BLOCKED`, `REVERIFICATION_REQUIRED` and `EXPIRED` (where a required document/eligibility expires).

- Seller sees the current status, submitted sections, missing/expired documents and Seller-visible correction message.
- Admin may approve, reject or request correction. Rejection/correction requires a reason code and a message intended for the Seller.
- Internal reviewer notes must be separate from Seller-visible comments.
- Seller can replace/resubmit a document or update permitted fields; every version is preserved for audit.
- Approval creates a versioned eligibility record. Suspension, block, expiry or loss of a mandatory licence disables the capabilities dictated by policy and removes ineligible listings from Buyer search.
- A change to payout bank beneficiary creates a new version and payout hold until independently verified and checker-approved. Apply the approved cooling-off/fraud-control policy.

### 5.3 Seller shop profile and storefront

Seller can manage approved public display name, shop description, logo/banner, business category, serviceable areas and approved operating information. Sensitive legal documents, personal contact details and payout information never appear on the public storefront. Profile changes that affect verification, tax or fulfilment must be routed for review when required.

### 5.4 Product and listing management

Seller can create, edit, save draft, submit, pause/deactivate and archive listings. Product fields should include:

- Product title, description and category/subcategory.
- Brand/manufacturer and brand evidence/permission where required.
- Seller SKU, variant/SKU, pack size, UOM, weight/dimensions and category-specific attributes.
- Product images and supporting documents, uploaded through validated/quarantined file flow.
- MOQ, order multiple, maximum quantity (if configured) and tiered wholesale prices.
- List/sale price, discount and validity dates, subject to approved pricing rules.
- Available stock, low-stock threshold, availability and dispatch capability.
- Tax attributes/HSN fields only as specified by the approved tax configuration; do not hardcode tax rates or legal classifications in client code.

Listing statuses: `DRAFT`, `SUBMITTED`, `UNDER_REVIEW`, `CORRECTION_REQUESTED`, `APPROVED/PUBLISHED`, `REJECTED`, `HIDDEN`, `BLOCKED`, `PAUSED`, `ARCHIVED` and `OUT_OF_STOCK` as applicable. Seller can view Admin moderation feedback and resubmit. Seller approval and listing approval remain separate controls.

### 5.5 Inventory and stock controls

- Maintain stock by sellable SKU/variant and dispatch location supported at launch.
- Update stock with positive/negative adjustment reason and timestamp.
- View on-hand, reserved, available and low-stock quantities.
- See stock movement history and active reservations in a read-only operational view where useful.
- Server must reserve stock atomically during checkout and release it on failed/expired/cancelled checkout according to policy.
- Seller cannot make stock negative or bypass reservation/confirmed order controls.
- Multi-warehouse is not in launch scope unless separately approved.

### 5.6 Seller order and dispatch management

- Seller sees only its own Seller POs and the order lines assigned to it; a multi-Seller parent order does not expose other Sellers' private information.
- Seller receives new paid/confirmed Seller PO notifications and can view items, quantities, packing requirements, deadlines and shipment instructions.
- Seller may accept/flag/reject only according to the approved order policy and state machine. A Seller cannot mark Buyer payment as successful or alter the parent order total.
- Seller performs pick, pack and ready-for-dispatch steps; enters package count, weight and dimensions where required.
- Seller requests shipment booking or pickup through the provider adapter; receives AWB, label/manifest and pickup details.
- Seller updates only permitted fulfilment actions. It cannot arbitrarily mark a shipment delivered or OBD accepted; carrier evidence controls those states.
- Seller receives tracking/exception updates and can respond to Admin requests for evidence or correction.
- Buyer personal contact/address details are not available through a general Seller API. Shipment label carries only what is necessary for carrier fulfilment under the approved privacy model.

### 5.7 Seller dashboard, earnings and payouts

Seller dashboard may show paid/confirmed Seller POs, items awaiting dispatch, shipped orders, accepted deliveries, top listings, low stock, gross Seller sales, approved adjustments/deductions, eligible payable, payout pending/processing/paid/failed/on-hold and settlement history.

For each Seller PO/settlement statement show: Seller list-price / payable basis, permitted adjustments, refund/reversal/hold, taxes/other deductions where approved, net payable, eligibility reason/state, payout reference, status and timestamps. The Seller item earnings/payable basis is the Seller list price, not the Buyer-facing price that includes Admin markup. Any commission distinct from markup is disabled unless separately approved and added as an explicit versioned component. Do not label gross order value as Seller earnings or platform revenue. Seller cannot edit markup, commission or payout status.

### 5.8 Seller consultations, support and notifications

Seller can see call requests, proposed slots, confirmed sessions and joining links; only authorized participants can join. Seller can open support/onboarding tickets and respond to Admin evidence requests. Notifications cover onboarding, corrections, approval/expiry, listing moderation, low stock, new Seller PO, dispatch deadline, shipment exception, OBD outcome, call schedule, complaints and payout state.

## 6. Admin Web Portal - information architecture

### 6.1 Recommended sidebar (nine primary areas)

The proposed nine-item structure removes duplicate queues while adding missing operational functions. It preserves the spirit of the original navigation without scattering one entity across multiple sections.

The canonical Admin navigation labels are the nine areas below, approved as CONF-08. LLD §4.8 field, masking, action and audit contracts remain authoritative. Audit, platform operations and case queues are placed inside these areas and remain separately permissioned.

| # | Primary navigation | Includes |
|---:|---|---|
| 1 | Overview | Business dashboard, operational queues, trends and alerts. |
| 2 | Buyers | Buyer list, profile, order history, active cases, buyer restrictions. |
| 3 | Sellers & Verification | Seller directory, new applications, correction queue, documents, approval lifecycle, Seller profile and Seller restrictions. |
| 4 | Products & Catalogue | Products, offers/SKUs, categories, brands, attributes, product moderation, hidden/blocked listings and content controls. |
| 5 | Orders & Fulfilment | Parent orders, Seller POs, shipments/AWB, tracking, OBD evidence, delivery exceptions, replacement and complaint cases. |
| 6 | Finance | Collections, payment attempts, markup rules, ledger, refunds, Seller payables, payouts, beneficiary changes and reconciliations. Any commission distinct from markup remains disabled unless separately approved. |
| 7 | Calls & Support | Call requests, scheduling, today's calls, call history, support tickets, complaint assignment and SLA queues. |
| 8 | Reports & Analytics | Business, Buyer, Seller, product, order, delivery, OBD, call, replacement and Finance reports. |
| 9 | Risk, Access & Settings | Global restriction/block views, fraud/risk flags, Admin users/roles, permissions, audit/security events, policy settings, notification templates and integration health. |

**Navigation changes from the original draft**

- “Seller Request” becomes tabs/queues inside **Sellers & Verification** (New, Under Review, Correction Requested, Rejected, Expiring). This avoids a Seller appearing in multiple independent modules.
- “Block list” becomes a global view inside **Risk, Access & Settings**, with contextual blocked filters retained inside Buyers, Sellers and Products. A block is a status with a reason/history, not a separate unmanaged copy of the record.
- “Call History” becomes a tab in **Calls & Support**, alongside requested, awaiting Seller, today's calls and reschedule/no-show queues.
- A new **Products & Catalogue** area is mandatory; product blocking cannot be managed only through Seller records.
- **Orders & Fulfilment** explicitly owns tracking, shipment exceptions, OBD evidence and replacement/complaint cases.
- Finance is expanded beyond pie charts to cover ledger, payout maker/checker, refunds and reconciliation.
- Admin role management, audit and integrations must exist from launch; they are grouped in the ninth area.

## 7. Admin portal - detailed page requirements

### 7.1 Overview dashboard

The dashboard is an operational command centre. Show KPI cards and action queues, not just vanity totals.

**Business KPI cards**

- Paid parent orders today / selected period.
- GMV as gross Buyer merchandise value under the approved metric definition. Exclude tax, delivery and platform fee. Display discount treatment explicitly. Do not use final captured collection as GMV.
- Buyer collection as the captured amount, shown separately from GMV.
- Platform-recognised revenue (calculation follows approved accounting model).
- Eligible Seller payable and outstanding payout amount.
- Refund amount and outstanding refund cases.
- Total Buyer accounts, daily active Buyers and newly registered Buyers.
- Approved/active Sellers and pending verification applications.
- Active published offers/listings.

**Operational queue cards**

- Payment pending/unknown and payment verification exceptions.
- Seller POs awaiting acceptance/packing/dispatch.
- Shipments delayed, pickup failed, delivery failed or RTO.
- OBD in progress, refused or missing-evidence exceptions.
- Replacement/complaint cases awaiting review or evidence.
- Seller applications awaiting review/correction.
- Calls awaiting Seller confirmation, scheduled today and missed/no-show.
- Payables awaiting eligibility review, payout approval or reconciliation.
- Provider/webhook/DLQ and integration-health alerts visible to authorized Operations/Security roles.

**Charts and lists**

- GMV and platform revenue trend with 7-day, 30-day, monthly, yearly and custom range presets.
- New Buyer registrations trend; optionally active Buyer trend.
- Orders by status; paid versus failed/unknown payments.
- Fulfilment and OBD success/refusal/exception trend.
- Recently registered Buyers and Sellers.
- Today's order activity: parent order ID, Buyer, Seller count, amount and order/payment state.
- Today's scheduled calls with time, Buyer, Seller, order and call status.

Every card must be clickable and open a filtered list preserving the selected date/range and metric definition. Store and display event timestamps consistently using Asia/Kolkata for business operations unless an Admin-selected timezone is supported.

### 7.2 Buyers page

**Buyer list columns**: Buyer ID, display name, masked mobile, business/shop name (if available), signup date, account status, total parent orders, paid/accepted orders, total captured spend, most recent order, open cases and last activity.

**Filters**: all, active, restricted, blocked, deactivated; new signups; daily/weekly/monthly active; no orders; first-time purchaser; repeat purchaser; high-value Buyer; order count/value range; signup date; last active; state/PIN code where authorized; open complaint/case; date range.

**Buyer profile tabs**

1. Overview: identity, business profile, signup/verification state, account activity and summary metrics.
2. Addresses: saved address count/default, masked summaries and permission-gated shipment address reveal.
3. Orders: parent order history, Seller POs, order totals, payment and fulfilment timeline.
4. Payments: payment reference, amount, method type, status, refunds and timestamps; no card credentials.
5. Calls & Cases: call requests/history, replacement/complaint tickets, evidence references and resolution.
6. Preferences & Consent: communication preferences, notice/consent records and deletion request state.
7. Restrictions & Audit: block/restriction reason, actor, effective time, review date, linked case and history.

Admin actions: view, assign support case, send approved message/notification, request information, restrict/block, unblock/reactivate and add internal note. Blocking requires reason code, free-text note, scope (login, checkout, calls, etc. as configured), effective time and optionally expiry/review date. Before blocking, show active order, shipment, refund and payout implications; do not silently cancel existing orders.

### 7.3 Sellers & Verification page

**Seller list columns**: Seller ID, legal/trading name, shop name, category, masked contact, verification state, registered date, approved date, published listing count, blocked listing count, paid Seller PO count, fulfilment metrics, eligible payable, payout exceptions and document expiry warning.

**Tabs/queues**: All Sellers; New Applications; Under Review; Correction Requested; Approved; Rejected; Suspended; Blocked; Reverification Required; Expiring Documents.

**Seller profile tabs**

1. Overview: legal/trading name, entity type, shop details, business type, status and key metrics.
2. Verification checklist: GST, PAN/business evidence, FSSAI/other category licence where applicable, authorised contact and reviewer decision per section.
3. Documents: quarantine/scan status, document version, validity, reviewer access history and decision evidence. Reviewer access must be logged.
4. Beneficiary: bank name, account holder and masked last four digits; change request, verification and payout hold status. Full bank data is not shown to ordinary Admin users.
5. Catalogue: published/draft/pending/blocked products, offer/SKU status, product moderation history and inventory snapshot.
6. Seller POs & Shipments: order lines owned by Seller, dispatch state, AWB, tracking, OBD result and exceptions.
7. Finance: Seller payable, adjustments, holds, payout history and reconciliation references; permission limited.
8. Calls & Cases: call participation, support and complaint history.
9. Audit: seller status, document, profile, bank-beneficiary and listing changes.

**Verification workflow**

- Review the submitted snapshot, not a moving form.
- Show each requirement as Pass, Fail, More Information Needed or Not Applicable, with rule version and evidence reference.
- “Request correction” requires a Seller-visible message and affected section(s); internal notes are separate.
- “Reject” requires a reason and outcome explanation.
- “Approve” is available only when every required check is passed and required beneficiary controls are complete or explicitly waived by policy.
- Approval creates a versioned eligibility record and publishes only the capabilities allowed by the approved rule set.
- A later mandatory-document expiry or suspension can revoke listing/fulfilment capability; existing orders must be routed through an exception policy.

### 7.4 Products & Catalogue page

**Product list columns**: Product/offer ID, title, Seller/shop, category, brand, SKU/variant count, status, MOQ, price range, stock state, created/updated date, moderation reason and visibility.

**Filters**: draft, submitted, under review, correction requested, published, paused, out of stock, hidden, blocked, archived; Seller; category/brand; creation date; price; stock; reported/prohibited/duplicate risk.

**Admin capabilities**

- Manage category/subcategory hierarchy, brands and attribute schemas.
- Review images, descriptions, claims, product documentation, duplicate listings and prohibited/restricted categories against approved policy.
- Approve/publish, request correction, reject, hide, block, pause or feature a listing with reason and effective date.
- Inspect version history and previous decisions.
- Configure approved banners, collections and featured products.
- Track blocked-product list with Seller, product, date, actor, reason, scope, case and unblock/review history.

Seller verification must not auto-approve a product. A block can apply to one listing/SKU, a category or Seller account only when the policy and action scope explicitly say so.

### 7.5 Orders & Fulfilment page

**Orders table columns**: Parent order ID, order date, Buyer, Seller count, final payable amount, payment status, parent order status, fulfilment status, OBD status, replacement/case flag, latest shipment event and exception/SLA age.

**Filters**: date; Buyer; Seller; parent order or Seller PO; payment state; order state; shipment state; AWB; OBD accepted/refused/in progress; delayed/failed/RTO; replacement/case state; amount range; service PIN code.

**Order detail**

- Parent order summary and immutable checkout quote/price/tax/fee snapshot.
- Buyer identity with masking rules and authorized address reveal for assigned shipment/case.
- Each Seller PO with its Seller, item lines, quantity, price snapshot and processing state.
- Payment intent/attempt/provider reference, captured amount and refund timeline.
- Each shipment's carrier, shipment ID, AWB, label, pickup, tracking history and event evidence.
- OBD evidence: shipment, authenticated carrier-agent reference, Buyer OTP verification reference/outcome, timestamps, provider event ID and accepted/refused state. Do not expose raw OTP.
- Replacement/complaint cases, evidence, decision, reverse pickup and replacement shipment.
- Admin intervention timeline and immutable audit references.

**Admin actions**: assign/resolve exception, request evidence, coordinate Seller/Buyer communication, cancel only under policy, initiate an approved refund proposal, request carrier reattempt, correct shipment mapping through a controlled audited command, escalate a case and add internal notes. Admin must not directly overwrite payment captured state, carrier delivery state, OBD acceptance or Seller payable. Manual correction requires evidence, permission, reason and a guarded state transition.

### 7.6 Finance page

Finance is a restricted workspace. Separate Finance Maker and Finance Checker; the same person cannot prepare and approve the same high-risk refund/payout/beneficiary action.

**A. Collections**

- Search by internal order, payment intent, payment attempt, provider order ID, provider payment ID, amount, date and state.
- Show initiated, authorized, captured, failed, pending, unknown, reversed and refunded states as applicable.
- Show amount/currency, provider references, payment method family, timestamps, signature/webhook/API verification status and reconciliation status.
- Payment “unknown” must remain visible and assigned for provider reconciliation; do not mark failed or paid based only on a mobile callback.

**B. Revenue and order value**

- Separate GMV/order value from platform-recognised revenue.
- Platform revenue is calculated only under the approved seller-of-record/agency/principal accounting model and approved markup/fee rules. Any commission distinct from markup is disabled unless separately approved.
- Show GMV, Buyer captured collection, discounts, refunds/reversals, taxes, delivery charges, provider fees, platform markup, Seller payable and adjustments as separate ledger components. GMV is not final captured collection.
- Use a finance reconciliation waterfall/table or stacked bridge as the primary composition view. A pie chart may be a secondary visual, but it must not imply that taxes, Seller proceeds or provider fees are all “platform revenue”.

**C. Profit**

- Show contribution profit only when direct variable cost inputs and revenue recognition are approved and reconciled.
- Do not display “Net Profit” as a calculated KPI until the accounting model includes the required direct costs, operating expenses, taxes, chargebacks, refunds and other material costs. Label it “Not configured” until then.

**D. Markup rules**

- The documented platform price component is Admin markup on Seller list price. Any commission distinct from markup is disabled unless separately approved and added as an explicit versioned component.
- Support approved percentage, fixed or hybrid markup rules only if needed and approved.
- Rule scope may be global, category, Seller or listing; each rule has effective-from/to, version, calculation base, tax/shipping/discount treatment and rounding rule.
- Preview impact and require approval before activation.
- Snapshot the applied rule/version on each relevant order; do not retroactively rewrite historic order economics.
- Whether Finance later approves a distinct commission, and the approved markup values themselves, remain pending. See `docs/DECISION_LOG.md` PRICE-07 and CONF-10.

**E. Seller payable and payout register**

- Payable register includes Seller, Seller PO, OBD/delivery eligibility, gross Seller payable basis, applied markup/rule version, adjustments, refund/hold, net payable, eligibility status and evidence. A distinct commission appears only if separately approved.
- OBD accepted is a canonical event consumed by Payables; refused or unverified OBD places the relevant payable/order under policy hold.
- Create payout proposal only for an eligible payable and verified active beneficiary version.
- Payout creation/execution uses idempotency and provider reference; RazorpayX requires an idempotency key for payout requests and IP allowlisting according to its current API documentation.
- Maker proposes; independent Checker approves/rejects; execution worker submits. Record every transition, provider status, failure, retry, reversal and bank-match.
- Bank account change creates a new beneficiary version and payout hold pending independent verification and checker approval. Never reveal full bank details to normal Admin views.

**F. Refund workbench**

- Support full/partial refund proposals tied to original captured payment and eligible order/line/case.
- Require reason, amount ceiling, original payment reference, policy validation and evidence.
- Route high-value refunds through maker/checker thresholds.
- Track proposed, approved, submitted, pending, processed, failed and retry-review states with every provider attempt preserved.
- Default to the original payment method, subject to the current applicable provider/legal workflow; any alternate method requires an explicit valid payer instruction and approval.
- Refunds update ledger/payable through controlled adjustment events; they must not silently overwrite the original order/payment history.

**G. Reconciliation**

Daily reconciliation must compare, as separate layers: internal captured payment ledger vs Razorpay payments; Razorpay settlements vs bank credits; Seller payable vs approved payout; RazorpayX payout status vs bank debit/beneficiary credit; refunds/chargebacks vs original capture; fees/taxes/adjustments vs Finance ledger. Unmatched items need an exception owner, amount, age, next action, evidence and resolution audit.

### 7.7 Calls & Support page

**Queues**: New Buyer requests; awaiting Seller response; awaiting Buyer confirmation; scheduled today; upcoming; reschedule requested; cancelled; no-show; completed; failed/technical issue.

**Call table columns**: Call ID, order ID, Buyer, Seller, requested time, proposed time, confirmed time, timezone, Admin coordinator, call status, start/end, duration, attendance and outcome summary.

**Workflow**: Buyer requests -> Admin checks eligibility -> Admin proposes times to Seller -> Seller confirms -> Admin confirms with Buyer -> session scheduled -> tokenized session opened -> attendance/duration recorded -> outcome/follow-up note saved. Participants must include Admin, Buyer and Seller. Store call provider reference and status, not reusable secret join tokens. Recording off by default.

Support/case management should include ticket ID, requester, linked Buyer/Seller/order/product, category, priority, owner, SLA target, evidence references, internal notes, user-visible messages, decision, resolution and reopened state.

### 7.8 Reports & Analytics page

Reports should include:

- Executive overview: order GMV, platform revenue, order funnel, repeat purchase, active Buyer/Seller counts.
- Buyer acquisition/activity: new signups, daily/weekly/monthly active Buyers, first purchase conversion, repeat purchase cohorts, top Buyers by paid order count/value.
- Seller performance: verification funnel, active Sellers, published listings, sales/PO counts, dispatch SLA, OBD acceptance/refusal and complaint rates.
- Product performance: published/blocked catalogue, views/search, add-to-cart/conversion where event instrumentation exists, units/orders, low-stock and out-of-stock.
- Order/fulfilment: orders by state, Seller PO split, time-to-dispatch, delivery SLA, shipment exceptions, OBD accepted/refused and RTO.
- Finance: captured collections, provider fees, markup/recognised revenue, Seller payable, payouts, refunds, chargebacks and reconciliation exceptions.
- Calls/support: request-to-schedule time, completion/no-show, case ageing and resolution SLA.
- Governance: Seller blocks, Buyer blocks, product blocks, Admin actions, role/access review and audit exports.

Filters: preset periods (today, yesterday, last 7 days, 30 days, month-to-date, quarter-to-date, year-to-date), custom start/end date, Seller, Buyer, category, order state and other permissioned dimensions. All reports must state the date basis: created date, captured date, accepted-delivery date, payout date or case-resolution date. Exports need role permissions, purpose/audit, sensible row caps and masking.

### 7.9 Risk, Access & Settings page

**Global restriction register**: Buyer blocks, Seller blocks, product/listing blocks and temporary restrictions. Each record stores target, scope, reason code, narrative note, actor, timestamp, evidence/case, effective date, optional expiry/review date, appeal/review status and unblock history.

**Admin identity and permissions**: provision/suspend Admin accounts, assign least-privilege roles, MFA, short idle timeout, step-up authentication for high-risk actions, session revocation and periodic access review.

**Audit and security**: searchable immutable events for verification decisions, account blocks, product moderation, order interventions, payout/refund approvals, beneficiary changes, policy changes, exports, access denials and break-glass use.

**Policy settings** (restricted): Seller eligibility/document rules, category licences, listing moderation rules, MOQ/quantity constraints, order limit, markup rule workflow, replacement reasons/windows, serviceability, OBD eligibility, call eligibility/slots, notification templates and SLA configuration. A commission rule distinct from markup may be configured only after separate Finance approval. All configuration changes must be versioned, approved, effective-dated and audited.

**Integration health**: payment/webhook processing, RazorpayX payout failures, delivery API and tracking/webhook health, Agora session errors, notification failures, SQS queue age/DLQ and search indexing lag. Retry/replay actions must be permissioned, idempotent and logged.

## 8. Admin roles and access boundaries

| Admin role | Allowed capabilities | Explicit boundary |
|---|---|---|
| Super Admin | Admin user and system configuration; emergency access management. | Cannot self-approve financial transactions. |
| Buyer Support | Buyer lookup, limited profile/order read, case creation and user-facing communication. | No unrestricted KYC/bank data or finance mutation. |
| Seller Operations | Seller queue, profile and listing operational tasks. | No payout approval or payment-state mutation. |
| Compliance Reviewer | GST/PAN/FSSAI/category evidence review and decision. | No payout approval. Document reveal is audited. |
| Catalogue Manager | Product/category/brand/media moderation and publication. | No payment/bank access. |
| Order/Logistics Operations | Seller PO, dispatch, shipment, tracking, OBD exception handling. | Cannot alter payment captured state, ledger or payout. |
| Finance Maker | Collections/reconciliation review, payable review, refund/payout proposals. | Cannot approve own high-risk proposal. |
| Finance Checker | Independent approval/rejection within configured limits. | Cannot prepare and approve the same proposal. |
| Call Coordinator | Buyer/Seller call requests, scheduling and session coordination. | No unrestricted financial or personal-record access. |
| Analyst | Approved aggregate/read models and exports. | No unrestricted row-level PII or financial secrets. |
| Security Auditor | Read audit/security events and control evidence. | Cannot mutate transactions or erase audit records. |
| Executive Read-only | Approved aggregate dashboards. | No raw KYC, full bank details or mutations. |

Permission checks must be enforced in the backend for every action and resource; hiding a button in the UI is not authorization.

## 9. Shared end-to-end workflows

### 9.1 Seller onboarding

Seller registers -> OTP verified -> business profile created -> documents submitted through secure upload -> quarantine and malware scan -> compliance rules evaluated -> reviewer checklist -> approve/reject/correction -> versioned eligibility granted -> Seller capability enabled. Expiry/suspension revokes only the affected capabilities according to policy and creates an operational queue for open orders.

### 9.2 Product publishing

Approved Seller drafts listing -> supplies attributes, images, SKU, MOQ, tier prices and stock -> submits -> Catalogue moderation -> approve/publish or correction/reject/block -> search projection updated -> published offer visible to Buyer. Seller can see moderation reason and resubmit.

### 9.3 Multi-Seller checkout and payment

Buyer selects quantities -> backend validates MOQ/price/stock/serviceability -> quote snapshot created -> stock reserved -> parent Buyer order and Seller PO records created in `CREATED` -> payment intent created -> Razorpay order created server-side -> Buyer completes checkout -> backend verifies signature and provider payment state -> captured event persisted once -> parent order confirmed -> persisted Seller POs move to `SENT_TO_SELLER` and Sellers are notified. Each Seller PO has separate fulfilment state and shipment.

Seller PO records are persisted with the parent order and stay invisible and non-actionable to Sellers until verified capture. See `docs/DECISION_LOG.md` CONF-01.

### 9.4 Seller dispatch and carrier handoff

Seller sees its PO -> prepares goods -> enters package data -> shipment booking requested -> provider returns shipment ID/AWB/label -> Seller hands parcel to carrier -> carrier tracking events update platform -> Buyer/Seller/Admin receive permitted status updates.

### 9.5 Open-box delivery

Carrier reports out-for-delivery -> authenticated agent starts OBD -> Buyer inspects under carrier procedure -> Buyer OTP verified by carrier -> carrier signs event with agent reference and verification evidence -> backend validates sequence/signature/shipment -> `DELIVERED_ACCEPTED` and `obd.accepted` event or `REFUSED`/exception. Payable eligibility consumes the accepted event; refused/missing evidence creates hold/case.

### 9.6 Call request

Eligible paid order -> Buyer requests call -> Admin coordinates Seller slot -> Buyer/Seller confirm -> Agora token generated for the session -> all three join -> duration/attendance/outcome stored -> call closes. Direct contact details remain hidden.

### 9.7 Replacement/complaint and refund

Buyer raises eligible item-level case -> policy and deadline validated -> Admin reviews evidence -> requests additional evidence or decides -> approved replacement/reverse pickup where supported, or refund proposal to Finance -> Finance Maker/Checker approval -> provider submits refund -> webhook/provider fetch reconciles -> ledger and Buyer/Seller case views update. Preserve original transactions and all attempts.

### 9.8 Seller payout and Finance reconciliation

Delivery/OBD accepted -> Payable eligibility rule evaluates all policy conditions -> ledger creates payable proposal -> Finance Maker reviews -> independent Checker approves -> payout worker submits idempotent RazorpayX payout to the verified beneficiary version -> provider webhook/fetch confirms state -> bank reconciliation matches debit/credit -> Seller sees final payout reference/status.

## 10. KPI definitions and dashboard calculation rules

| Metric | Definition / calculation rule | Notes |
|---|---|---|
| Total Buyer accounts | Distinct Buyer profiles created, excluding test/deleted records under retention rules. | Not a measure of active users. |
| Daily active Buyers (DAB/DAU) | Distinct active Buyer IDs with a meaningful authenticated foreground activity in the local business day. | Exclude background refresh, push delivery and bots. Document events included. |
| New signups | Distinct Buyer profiles created in the selected period. | Use signup-created timestamp. |
| Active Sellers | Approved, not suspended/blocked/expired, and at least one purchasable published offer. | Show approved Sellers separately from operationally active Sellers. |
| Total orders | Distinct parent Buyer orders. | Seller POs are a separate operational count; never add POs to parent-order count. |
| GMV | Gross Buyer merchandise value under the approved metric definition. Exclude tax, delivery and platform fee. Display discount treatment explicitly. | Do not use final captured collection as GMV. Discount treatment in the approved metric definition remains pending. |
| Buyer collection | Captured amount attributable to paid parent orders in the selected cohort/date basis. | Show refunds/reversals separately. Avoid counting attempts twice. This is not GMV and not platform revenue. |
| Platform revenue | Finance-approved recognised markup/fees under the confirmed legal/accounting model. Any commission distinct from markup is disabled unless separately approved. | It is not automatically equal to Buyer gross collection or GMV. |
| Seller payable | Amount due to Seller according to ledger and approved eligibility/adjustments. | It is a liability/payable, not platform cost/profit by default. |
| Contribution profit | Recognised platform revenue less defined direct variable costs. | Only show after Finance signs off input definitions. |
| Net profit | Accounting revenue less all recognised costs/expenses/tax/adjustments under approved books. | Do not derive from dashboard transaction values alone. |
| Repeat Buyer | Buyer with at least two qualifying paid parent orders in the selected observation window. | Define observation window on report. |
| Frequently ordering Buyer | Rank by paid parent order count, with captured spend as secondary sort/filter. | Avoid a manually chosen “frequent” label without threshold. |
| Order success rate | Parent orders reaching the approved successful terminal state divided by eligible parent orders in the same cohort. | State whether denominator is created, paid or fulfilled orders. |
| OBD acceptance rate | OBD-eligible delivery attempts ending in `DELIVERED_ACCEPTED` divided by completed OBD attempts. | Exclude in-progress attempts; separately report refusals and evidence failures. |

All graphs require: metric definition tooltip, date basis, timezone, currency and filter context. Finance charts should use a reconciliation bridge/waterfall and exception table; pie charts are optional secondary summaries only.

## 11. Notifications and event ownership

| Event | Buyer | Seller | Admin / operations |
|---|---|---|---|
| Seller application submitted/correction/approved/rejected | - | Yes | Verification queue/decision audit |
| Listing submitted/approved/correction/blocked | Product visibility as relevant | Yes | Catalogue queue |
| Payment captured/failed/unknown | Yes | Paid Seller PO notification only after confirmed capture | Collections/exception queue |
| Seller PO persisted in `CREATED` | Order timeline | No. Records stay invisible until capture | Fulfilment dashboard |
| Seller PO sent after capture / dispatch due | Order timeline | Yes, only after `SENT_TO_SELLER` | Fulfilment dashboard |
| AWB/tracking/exception | Yes | Yes | Order/logistics queue |
| OBD accepted/refused/missing evidence | Yes | Relevant Seller | Order/Finance hold/case |
| Call requested/slot changed/session scheduled | Yes | Yes | Call queue |
| Replacement/case/refund update | Yes | Relevant Seller | Case/Finance queue |
| Payable/payout state | - | Yes | Finance register/reconciliation |

Notification delivery failure must be observable and retryable; it must not change a payment, order, shipment or payout business state.

## 12. Security, privacy and operational requirements

1. Independent Admin authentication, MFA, short idle timeout, secure cookies and step-up authentication for high-risk actions.
2. Backend RBAC and object-level authorization on every read/write endpoint; least privilege and role separation.
3. Maker/checker for configured refunds, payouts, beneficiary changes and markup-rule changes; no self-approval. A commission rule distinct from markup uses the same maker/checker control only if separately approved.
4. Immutable audit history with actor, action, resource, reason, timestamp, correlation ID and before/after references.
5. Encryption in transit and at rest; KMS-backed envelope encryption for bank beneficiary data; secrets in managed secret storage only.
6. Quarantined uploads, malware scanning, file-type/size validation, short-lived authorized document links and document access audit.
7. Idempotency for checkout, payment attempts where supported locally, refunds, shipment creation, payout requests and webhook processing.
8. Verify provider webhook signature against the raw request body; deduplicate by provider event ID; expect retries and out-of-order events; use provider fetch/reconciliation for uncertain cases.
9. Use integer minor units/decimal-safe money arithmetic. Never use floating-point money calculations.
10. Store immutable quote, order, tax, price and markup snapshots. Version policy/configuration rules and apply them prospectively.
11. Do not leak PII or credentials through application logs, analytics, URLs, notifications or error messages.
12. Monitor API latency/errors, payment unknowns, webhook age/failures, queue age/DLQ, shipment sync, OBD exceptions, payout failures, search lag, authentication anomalies and notification retries.
13. Define backup/restore, incident response, access review, retention, grievance, deletion and data-subject request procedures with qualified advisors.
14. Test backup restore, payment reconciliation, payout failure recovery, duplicate webhook, out-of-order carrier event, stock race and OBD refusal before production.

## 13. Release priority

| Priority | Capability |
|---|---|
| P0 - Launch critical | Auth/roles; Buyer registration/profile/address; catalogue discovery; MOQ/tier prices; cart/checkout; payment verification; parent order + Seller PO; Seller onboarding/approval; Seller listing/stock; supplier-direct dispatch; carrier integration; mandatory OBD evidence; Finance ledger/reconciliation; Seller payable/payout controls; Admin RBAC/audit; calls if promised in business launch; replacement/case path; operational alerts. |
| P1 - Important | Advanced analytics/cohort reports; richer product recommendations; reviews/ratings; bulk catalogue/inventory tools; saved filters; scheduled report exports; advanced content campaigns. |
| P2 - Later, only after approval | Multi-warehouse/WMS, RFQ/bidding, credit/BNPL, wallet, international commerce, broad CRM/ERP integrations, automated marketplace split settlement via Route, advanced loyalty/promotion engine. |

A capability is not production-ready merely because a UI exists. Its API authorization, failure path, audit trail, state transitions, reconciliation and operational owner must also be implemented and tested.

## 14. Acceptance criteria - launch gates

- A Seller cannot publish products or accept orders until all required onboarding checks are approved and active.
- Product/listing moderation is independent from Seller verification; blocked products cannot appear in Buyer search or checkout.
- Buyer checkout uses server-calculated price/tax/fees and validates MOQ, multiples, stock, address serviceability and the parent order cap.
- One Buyer parent order can create multiple Seller POs; each PO has independent fulfilment and shipment tracking.
- Payment success is never inferred only from a mobile callback; captured provider state is verified and recorded exactly once.
- The Buyer, Seller and Admin see consistent but permission-appropriate order/payment/shipment status.
- OBD cannot become accepted without validated carrier-agent evidence and Buyer OTP verification reference; raw OTP is never stored/displayed in Admin pages.
- Seller payable cannot become eligible from payment capture alone; the approved eligibility rule consumes delivery/OBD evidence and other holds.
- A payout cannot be created for an unverified/held beneficiary and cannot be maker-approved by the same person.
- Every refund, payout, beneficiary, markup-rule, Seller verification, product block, Buyer/Seller block and order intervention has a traceable audit event.
- Buyer/Seller direct personal contact details remain masked except for tightly permissioned, audited operational use.
- Calls use short-lived session tokens; only eligible participants join; recording is disabled by default.
- Dashboards distinguish parent orders from Seller POs, GMV from Buyer captured collections, Buyer collections from platform revenue, Seller payable from profit, and contribution profit from net profit.
- Reports are reproducible for a selected date basis and timezone; exports are permissioned and audited.

## 15. Final gaps to close before sign-off

1. Legal entity and operating model: marketplace/agent vs principal/reseller; merchant of record; Seller and Buyer contract parties; invoice issuer; ownership/risk in goods; GST/TCS/TDS and accounting entries.
2. Payment provider approval: exact Razorpay merchant account setup, ability to collect for the confirmed Seller/reseller structure, ₹15 lakh transaction support by payment method/acquirer, payout funding source, payout limits, settlement schedule, refunds, chargeback and bank reconciliation access. Razorpay Route is not part of the launch baseline.
3. Markup and any separately approved commission: calculation base, percentage/fixed/hybrid, GST treatment, whether delivery/discount/tax is included, rounding and rule approval. A commission distinct from markup is disabled unless separately approved.
4. Buyer profile: whether business verification/GSTIN is mandatory; who can place orders; billing/invoice data requirements.
5. Seller eligibility: entity-specific document list, category-specific licences, document validity and automated/manual validation method.
6. OBD: carrier(s), supported PIN codes/categories, inspection scope, OTP process, partial acceptance policy, refusal reasons, fraud/evidence disputes and service failure fallback.
7. Replacement/refund: request window, eligibility, evidence, partial quantity handling, reverse pickup, forward/reverse freight responsibility, refund funding and SLA.
8. Delivery: shipping charge source, carrier rate rules, declared value/insurance, dispatch cut-off, SLA and RTO handling.
9. Calls: allowed categories, request window, slot duration, cancellation/reschedule/no-show rules, provider contract, retention and consent policy.
10. Operations: Admin staffing, support hours, escalation contacts, incident owner, daily reconciliation owner and approval limits.
11. Scale: confirm whether “about 1,000 per day” means visitors, registered Buyers, DAU or orders; define peak concurrency, catalogue size, average order volume and traffic burst profile.

## 16. External references and implementation notes

These references support design controls; they do not replace legal/provider review. Verify the live documentation and contractual capability again when implementing production credentials.

- **R1 - Reserve Bank of India, Master Direction on Regulation of Payment Aggregators (updated 11 November 2026).** The Direction defines marketplace and PA, and paragraph 10 states that a PA shall aggregate funds only for contracted merchants and that a PA business shall not carry out marketplace business. Applicability depends on SabKuch's actual role, contracts and funds flow; obtain qualified advice before fixing merchant-of-record or funds custody. https://rbi.org.in/Scripts/BS_ViewMasDirections.aspx?id=12896
- **R2 - Gazette of India, DPDP Act commencement notification, 13 November 2025.** The notification phases commencement; the 18-month provisions are scheduled from 13 May 2027. Build privacy notices, purpose limitation, data minimisation, access controls, retention and data-rights workflows ahead of the applicable dates; legal counsel should confirm the provisions applicable at launch. https://egazette.gov.in/WriteReadData/2025/267647.pdf
- **R3 - Razorpay Payouts API documentation.** Current documentation states payout requests require an idempotency key and IP allowlisting; page last modified 1 December 2026. https://razorpay.com/docs/api/x/payouts
- **R4 - Razorpay Webhooks documentation.** Webhooks are asynchronous server-to-server notifications; verify signatures, expect retries, and deduplicate event IDs. A client callback is not a substitute for server-side verification. Page last modified 2 December 2026. https://razorpay.com/docs/webhooks

---

**End of document - SKW-FS-001 v1.0**
