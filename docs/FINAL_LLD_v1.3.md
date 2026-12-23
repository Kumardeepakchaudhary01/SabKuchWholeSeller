# B2B Wholesale Commerce Platform

## Final Low-Level Design (LLD)

Document ID: B2B-WM-LLD-001  
Version: 1.3 - Solo-Developer Execution Baseline  
Date: 23 December 2026  
Parent HLD: B2B-WM-HLD-001 v1.0  
Classification: Confidential - Client Project  
Application channels: React Native Buyer/Seller mobile application; Next.js Admin web portal  
Backend: NestJS + TypeScript modular monolith

> **Architecture status:** This document is the implementation-level design baseline derived from the approved HLD. It is not a declaration that production infrastructure, provider accounts, legal operating arrangements, tax configuration, PCI scope, or operational readiness have already been completed. Production activation remains gated by the prerequisites in this document.

## Change log — v1.2 engineering closure (retained)

This v1.2 engineering closure extends the v1.1 implementation baseline with explicit decision gates, pricing and accounting contracts, state transition rules, API/idempotency matrix, database constraints, event processing, authorization, inventory/quote concurrency, refund/payout/reconciliation, OBD evidence, Admin KPI definitions and production SLO/QA release gates. Existing HLD architecture and v1.1 details remain in force unless this section explicitly refines them. A design being documented does not mean a legal or provider prerequisite is approved.

### v1.3 execution update

Version 1.3 fixes the technical execution baseline for a solo developer, including the correct trust model for mobile APIs, an Admin BFF-only browser path, app attestation, NestJS guard order, provider webhook isolation, fixed implementation defaults, dev/sandbox feature flags, repository workflow and feature Definition of Done. Legal, tax, Finance and provider facts remain explicit live-production gates.

| **Gap ID** | **Section changed**        | **What changed**                                                                                                                                    | **Severity** | **Resolved?**                                 |
|------------|----------------------------|-----------------------------------------------------------------------------------------------------------------------------------------------------|--------------|-----------------------------------------------|
| G-01       | §3.1; Appendix D.2         | Removed Blinkit competitor paragraph from product rationale; retained public references only under “Market UX reference — not a design authority”.  | P1           | Y                                             |
| G-02       | §1.2                       | Verified source already says “money in integer paise”; proofread authority decisions and retained exact correct wording. No source typo found.      | P0           | Y                                             |
| G-03       | §2.4; §3.11; §17           | Added SMS adapter, TRAI DLT PE/header/template/consent registration, ownership and live-SMS gate. Provider remains unselected pending procurement.  | P1           | Y — design; live gate pending                 |
| G-04       | §3.3 Stage 5; §3.12; §13.9 | Specified AWS KMS envelope encryption, AES-256-GCM, encrypted DEK, key custodian, rotation, decryption path, approver and break-glass audit.        | P0           | Y                                             |
| G-05       | §3.5; §3.6                 | Added complete OTP request/verify contracts, challenge ID/token, expiry, resend, attempts, anti-replay, non-enumeration responses and error codes.  | P0           | Y                                             |
| G-06       | §2.4                       | Replaced ASCII topology with embedded rendered deployment diagram and AWS service/component caption table.                                          | P1           | Y                                             |
| G-07       | §2.10; §12.6               | Added worker-to-queue mapping, event types, concurrency, scaling metrics and DLQ behaviour.                                                         | P1           | Y                                             |
| G-08       | §3.9; §9.11; §13.11        | Added deletion, consent withdrawal and recovery endpoints; tombstone/PII-scrub model; retention/legal-hold exceptions; passwordless-only decision.  | P1           | Y — design; legal retention approval pending  |
| G-09       | §2.9; §14.7                | Explicitly accepted Meilisearch CE as single-node/non-critical, DB category/detail fallback, rebuild target and staleness alerts.                   | P1           | Y                                             |
| G-10       | §4.8                       | Added per-screen Admin IA matrix: role, permission, shown/masked fields, actions and audit event.                                                   | P0           | Y                                             |
| G-11       | §3.7; §13.12               | Added OTP purpose enum, device-bound challenge policy, SIM-swap and recycled-number controls.                                                       | P1           | Y — carrier risk signal integration pending   |
| G-12       | §3.12; §13.9               | Quantified beneficiary-change payout hold, dual control, release/cancel triggers and in-flight payout treatment.                                    | P1           | Y — assumptions require business confirmation |
| G-13       | §13.11; §18.2              | Added entity retention schedule and explicit legal-owner/date placeholders for every unresolved period.                                             | P1           | Y — periods pending legal/privacy approval    |
| G-14       | §13.10                     | Added canonical audit schema, mandatory action list, hash chain and tamper-evidence controls.                                                       | P1           | Y                                             |
| G-15       | §8.12; §15.3               | Verified existing RLS DDL and SET LOCAL mechanism; added controlled Admin/worker paths and mandatory cross-tenant integration test.                 | P0           | Y                                             |
| G-16       | §3.5; §3.8; §13.2          | Replaced open Cognito wording with access/ID/refresh lifetimes, rotation/revocation, active-role DB lookup and Admin step-up.                       | P1           | Y — final user pool config validation gate    |
| G-17       | §9.8                       | Added RFC 7807 problem+json contract, stable error catalogue, HTTP mapping and trace/correlation propagation.                                       | P1           | Y                                             |
| G-18       | §8.9; §9.9; §11.11         | Specified Idempotency-Key format, scope, TTL, payload replay/conflict semantics and coverage of all mutating commands.                              | P0           | Y                                             |
| G-19       | §2.5                       | Added allow-listed HTTPS deep links, token-free links and server-side authorization on resource resolution.                                         | P1           | Y                                             |
| G-20       | §2.6                       | Added weak-network/offline cache, encrypted draft queue, forbidden queued mutations and version-conflict resolution.                                | P1           | Y                                             |
| G-21       | §2.7                       | Added English/Hindi launch localization, Indic Unicode normalization, script/transliteration and time/number formatting.                            | P1           | Y                                             |
| G-22       | §2.8; §9.10                | Added minimum app version, soft/hard upgrade policy and API version negotiation.                                                                    | P1           | Y                                             |
| G-23       | §3.2; §4.8; §9.10          | Added phone/IP/device/user/scope-based limits and 429 Retry-After behaviour.                                                                        | P0           | Y                                             |
| G-24       | §3.10; §8.13; §12.7        | Added consent entity, versioned notice/terms evidence and consent granted/withdrawn events.                                                         | P1           | Y                                             |
| G-25       | §12.8                      | Added Seller SUSPENDED/BLOCKED event catalogue and consumers for search, offers, POs, payouts, notifications, audit.                                | P1           | Y                                             |
| G-26       | §10.9; §11.10; §12.9       | Added trigger taxonomy, partial/full refund contract, state machine, gateway attempt/reconciliation and compensating ledger entries.                | P0           | Y — credit-note policy is gated               |
| G-27       | §10.8; §12.10; §17         | Added tax-engine design: HSN/rate lookup, POS, inclusive/exclusive, invoice series, IRN/QR, ECO GST-TCS extension; statutory values remain pending. | P0           | Y — tax/legal configuration gated             |
| G-28       | §10.2; §11.9; §12.11       | Added authorize/capture/void/expiry/failure/unknown lifecycle, capture timeout and reconciliation; captured-only fulfilment remains.                | P0           | Y                                             |

Source note: the prompt references a separate Table C defining P-01..P-11, but that table was not included in the supplied gap-register text or v1.0 file. The gate mapping in §17.4 is therefore explicitly marked \[ASSUMPTION — requires confirmation\] and is cross-walked to the existing §17.2 prerequisites.

## Document control

| **Item**           | **Value**                                                                                                                                                                                                |
|--------------------|----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------|
| Master HLD         | B2B-WM-HLD-001 v1.0                                                                                                                                                                                      |
| LLD document       | B2B-WM-LLD-001 v1.3                                                                                                                                                                                      |
| Architecture owner | Developer / Technical Owner                                                                                                                                                                              |
| Authority          | HLD v1.0 is the architecture source of truth; this LLD supplies implementation detail.                                                                                                                   |
| Change control     | Material changes to technology, funds flow, ownership boundaries or security invariants require an Architecture Decision Record (ADR).                                                                   |
| Intended audience  | Backend, mobile, web, QA, DevOps/SRE, Security, Finance Operations and Compliance teams                                                                                                                  |
| Status             | Solo-Developer Execution Baseline v1.3 — technical defaults fixed for implementation; local/development/sandbox build may proceed; live financial and production gates remain pending as recorded in sections 17, 19 and 20. |

## Revision history

| **Version** | **Date**    | **Summary**                                                                                                                                                                                                                                                                                                                                                   |
|-------------|-------------|---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------|
| 1.0         | 20-Dec-2026 | Consolidated implementation-level design, registration and Admin data model, OOP patterns, database/API/event contracts, security and production controls.                                                                                                                                                                                                    |
| 1.1         | 20-Dec-2026 | Surgical gap closure G-01..G-28; verified V-01..V-18; production gate register P-01..P-11; unchanged HLD decisions and 12 engineering invariants preserved.                                                                                                                                                                                                   |
| 1.2         | 23-Dec-2026 | Engineering closure: financial decision gate; canonical pricing and subledger model; expanded state machines; API/idempotency contract matrix; DB constraints; outbox/webhook/DLQ; endpoint/object authorization; inventory/quote concurrency; refund/replacement policy; payout/reconciliation; OBD evidence; Admin KPI contracts; NFR/DR/security/QA gates. |
| 1.3         | 23-Dec-2026 | Solo-developer execution baseline: correct API trust model; mobile attestation; Admin BFF ingress; authorization guard pipeline; webhook isolation; fixed engineering defaults; dev/sandbox feature flags; implementation workflow and feature Definition of Done. |
| 1.3-M0      | 23-Dec-2026 | Canonical reconciliation of CONF-01..CONF-05, CONF-08 and CONF-09: Seller PO persist-then-activate; one state vocabulary; one public route set; pagination defaults; Admin navigation labels; RFC 7807 error envelope. Unrelated legal/tax/Finance/provider gates remain pending. |

## Table of contents

1.  Purpose, scope and design authority
2.  Product and channel architecture
3.  Registration and progressive profiling
4.  Admin portal: roles, screens and data visibility
5.  Architecture principles and module boundaries
6.  OOP design and design-pattern allocation
7.  Backend code structure and module contracts
8.  Database low-level design
9.  API design and contract standards
10. Core workflow designs
11. State machines and concurrency controls
12. Event-driven processing and integrations
13. Security, privacy and threat controls
14. Reliability, observability and performance
15. Testing and acceptance strategy
16. CI/CD, migrations, deployment and recovery
17. Implementation sequence and production gates
18. Assumptions, decisions and unresolved real-world prerequisites  
    Appendix A. Key entity and table catalogue  
    Appendix B. API endpoint checklist  
    Appendix C. Event catalogue  
    Appendix D. Reference material and traceability

> 19\. Engineering gap closure addendum and implementation contracts

> Appendix E. Decision, API and evidence artefact checklist
> 20. Solo-Developer Execution Baseline and API Security Architecture
> Appendix F. Solo-developer implementation checklist

# 1. Purpose, scope and design authority

## 1.1 Purpose

This LLD translates the final HLD into implementable design decisions. It describes the responsibilities and boundaries of modules, frontend applications, classes, services, repositories, database schemas, APIs, events, transactions, state transitions, authorization controls, operational processes and tests.

The engineering objective is to build a secure B2B wholesale commerce platform supporting:

- Guest catalogue browsing and vernacular search.
- Buyer and Seller registration in one role-aware React Native application.
- Seller onboarding, document verification and catalogue/offer management.
- Multi-Seller cart, quote, pricing, tax snapshot and atomic inventory reservation.
- One Buyer order, one PaymentIntent and separate Seller purchase orders and shipments.
- Buyer collection through Razorpay Payment Gateway.
- Supplier payable and separately approved supplier payout through RazorpayX.
- Supplier-direct fulfilment, tracking and mandatory Open Box Delivery (OBD).
- Admin-mediated audio/video packaging inspection through Agora.
- Complaints, exchanges, refunds, reconciliation, notifications, audit and operational analytics.

## 1.2 Authority and change control

The HLD v1.0 remains authoritative for architecture and business choices. This LLD must not silently change:

- Modular monolith and NestJS/TypeScript backend.
- React Native Buyer/Seller app and separate Next.js Admin web application.
- AWS Mumbai initial region, API Gateway REST + WAF + Cognito authorizer, ECS Fargate.
- PostgreSQL Multi-AZ as source of truth, RDS Proxy and one read replica for eligible reads.
- Redis for cache, rate counters and ephemeral coordination only.
- SQS Standard + DLQ and transactional outbox/inbox.
- Meilisearch Community Edition as rebuildable search projection.
- Razorpay PG for collections, RazorpayX for supplier payouts; Razorpay Route is not selected.
- Auto-capture preference; fulfilment only after verified capture.
- Multi-Seller cart, atomic all-or-nothing inventory reservation, separate Seller POs/shipments.
- Supplier-direct dispatch, mandatory OBD, carrier label-only Seller disclosure of Buyer delivery details.
- INR-only launch, money in integer paise, UTC storage and Asia/Kolkata display.
- Maximum final Buyer payable of INR 15,00,000 inclusive of taxes, delivery and fees after discounts.

Any proposed change must have an ADR containing context, alternatives, decision, security impact, data migration, rollback and operational consequences.

## 1.3 Scope boundaries

Included: launch capabilities listed above. Excluded at launch: platform warehouse/WMS, international commerce, foreign currency, BNPL/credit, wallet/stored value, RFQ/bidding, general self-service returns, automatic marketplace split settlement via Razorpay Route and full ERP replacement.

## 1.4 Engineering invariants

1.  Backend is authoritative for identity, authorization, prices, inventory, order state, payment state, OBD acceptance and supplier payable eligibility.
2.  PostgreSQL is the source of truth. Redis and Meilisearch are not sources of truth.
3.  Every public mutating command has scoped idempotency. Every provider webhook has a durable inbox and unique provider-event identity.
4.  No module directly writes another module’s tables.
5.  A React Native callback never proves that payment was captured.
6.  Payment authorization is not payment capture; fulfilment requires verified captured state.
7.  Buyer collection, gateway settlement, supplier payable and supplier payout are separate states and accounting events.
8.  Financial journals are append-only and balanced; corrections use compensating entries.
9.  Seller-owned data is tenant-scoped in application authorization and PostgreSQL RLS.
10. Search, notifications, calls and analytics failures cannot corrupt orders, payment or ledger state.
11. External-provider calls happen outside database transactions and are protected by timeouts, idempotency, circuit breakers and reconciliation.
12. Sensitive data is not put in URLs, logs, analytics, search indexes or mobile persistent storage unless specifically required and approved.

# 2. Product and channel architecture

## 2.1 Application topology

| **Application**   | **Technology**                               | **Users**                 | **Responsibility**                                                                                                      |
|-------------------|----------------------------------------------|---------------------------|-------------------------------------------------------------------------------------------------------------------------|
| Shared mobile app | React Native + TypeScript                    | Guest, Buyer, Seller      | Catalogue, search, registration, Buyer checkout/orders, Seller onboarding/catalogue/stock/POs, calls and notifications. |
| Admin portal      | Next.js + TypeScript                         | Internal Admin roles      | Operations, verification, moderation, fulfilment exceptions, finance maker/checker, support, audit and analytics.       |
| Backend API       | NestJS + TypeScript                          | All clients and providers | Authentication mapping, authorization, domain rules, REST APIs and commands.                                            |
| Worker processes  | Same backend codebase, separate ECS services | Internal                  | Outbox dispatch, webhooks, reconciliation, search sync, notifications, document scanning and scheduled jobs.            |

The Buyer and Seller experiences share one mobile binary, but use separate navigation trees, permission-aware screens and backend-authorized active-role context. A client-side role switch is never an authorization grant.

## 2.2 Mobile app navigation

**Guest area:** splash/app config, location or PIN-code entry, home, categories, search, product detail, sign-in prompt.

**Buyer area:** home, categories, search, product detail, cart, quote/checkout, payment, orders, shipment tracking, OBD status, call request, complaints/exchange, invoices/receipts, profile, business details, addresses, compliance details and notifications.

**Seller area:** onboarding, verification status, document centre, Seller profile, bank beneficiary (masked), dashboard, products/offers, product editor, inventory adjustments, purchase orders, packing/dispatch, shipment tracking, payable summary, payout history, call schedule and notifications.

The active role is returned by the backend after `POST /api/v1/session/active-role`. The app must not infer authorization from locally stored navigation state.

## 2.3 Admin web architecture

Use a separate Next.js deployment and separate Admin authentication/session policy. Recommended production web pattern:

- Next.js server-side session/BFF layer for Admin browser authentication.
- Secure, HttpOnly, SameSite cookies; CSRF protection for cookie-authenticated state changes.
- MFA and step-up authentication for sensitive financial, bank, role and configuration actions.
- Strict Content Security Policy, HSTS, `frame-ancestors 'none'`, exact CORS allow-list and security headers.
- Server-side authorization for every route and data fetch; client-side route hiding is only a UX aid.
- No API secrets, provider credentials or long-lived bearer tokens in browser JavaScript/local storage.

SMS/OTP delivery is behind a server-side provider adapter. Production SMS requires Principal Entity, header/sender-ID and content-template registration under the applicable TRAI DLT process; see §3.11 and gate P-08.

## 2.4 Topology

Figure 2-1. Production topology — components and service mapping

| **Component**         | **AWS service / placement**                                                 | **Responsibility**                                                            |
|-----------------------|-----------------------------------------------------------------------------|-------------------------------------------------------------------------------|
| DNS / edge            | Route 53; API Gateway REST; AWS WAF                                         | DNS, TLS edge, threat filtering, route throttling                             |
| Authentication        | Amazon Cognito User Pool authorizer                                         | Token validation; backend still performs business authorization               |
| Private ingress       | VPC Link v2; internal load balancer                                         | Private routing into application subnets                                      |
| API runtime           | Amazon ECS Fargate API service                                              | NestJS modular monolith; stateless API tasks across AZs                       |
| Worker runtime        | Amazon ECS Fargate worker services                                          | Outbox, webhooks, reconciliation, search, documents, notifications, analytics |
| Transactional data    | Amazon RDS for PostgreSQL Multi-AZ; RDS Proxy                               | Writer is source of truth; TLS and KMS encryption                             |
| Read scale            | PostgreSQL asynchronous read replica                                        | Eligible list/catalogue/report queries only                                   |
| Cache                 | Amazon ElastiCache Redis/Valkey-compatible                                  | Cache, rate counters, ephemeral coordination; never stock/financial truth     |
| Messaging             | Amazon SQS Standard + DLQs                                                  | At-least-once async transport; idempotent consumers                           |
| Object storage        | Private Amazon S3 + KMS                                                     | Quarantine, clean documents, evidence and private media                       |
| Search                | Private EC2 + encrypted EBS hosting Meilisearch CE                          | Single-node non-critical rebuildable projection                               |
| Secrets / key custody | AWS Secrets Manager + AWS KMS                                               | Provider secrets, data-key generation, audit signing and encryption           |
| External providers    | Razorpay PG, RazorpayX, selected carrier, Agora, SES, FCM/APNs, SMS adapter | Provider-specific ports/adapters; credentials server-side only                |

## 2.5 Deep-link security policy

Only allow-listed HTTPS App Links / Universal Links on the owned application domains may be handled. The allow-list is environment configuration and includes exact hostnames and route prefixes; reject arbitrary schemes, wildcard hosts, open redirects and untrusted redirect parameters. Links contain opaque resource IDs and non-sensitive action hints only. A deep link MUST NOT contain access tokens, refresh tokens, OTPs, payment signatures, presigned URLs or authorization claims. On resolve, the client calls the authenticated API; the server re-checks identity, current role grant, tenant/resource ownership, state and permission. A valid link is never a grant. Expired or unauthorized links resolve to a safe generic screen without revealing resource existence. Log link resolution result and resource reference, not secret query values.

## 2.6 Weak-network and offline strategy

| **Data / command**                                                                                                         | **Offline behaviour**                                                                    | **Conflict / security rule**                                                                                                                            |
|----------------------------------------------------------------------------------------------------------------------------|------------------------------------------------------------------------------------------|---------------------------------------------------------------------------------------------------------------------------------------------------------|
| Public categories, product descriptions and public images                                                                  | Cache with bounded TTL and catalogue document version; mark stale content visibly.       | No price or inventory guarantee. Purge on logout where personalized data exists.                                                                        |
| Buyer/Seller profile summaries and recent order summaries                                                                  | Cache minimal encrypted snapshots for read-only display.                                 | Never store restricted KYC/bank/address payloads beyond the minimum approved OS-secure cache. Revalidate on reconnect.                                  |
| Cart draft                                                                                                                 | Local encrypted draft is allowed; synchronize using cartVersion and per-item version.    | Server revalidates offer, price, MOQ, stock and availability. Last-write-wins is not allowed for quantities; return conflict and require refresh/merge. |
| Checkout quote / order / payment / refund / payout / inventory / PO dispatch / bank change / consent withdrawal / deletion | Do not silently queue or replay as offline commands. Require online server confirmation. | User must retry explicitly. Financial commands retain the same idempotency key when outcome is uncertain.                                               |
| Seller stock adjustment                                                                                                    | Offline draft may be prepared but cannot be committed offline.                           | On reconnect require If-Match/version and reason code; conflict is shown to Seller.                                                                     |
| Notifications                                                                                                              | Push/SMS state is server-owned; client may queue only local display acknowledgement.     | No state transition or financial action is inferred from a notification.                                                                                |

Offline storage uses OS-encrypted app storage, excludes provider secrets and raw payment/identity data, and is cleared on logout, account revocation, role removal or app integrity policy failure. No background auto-retry is permitted for commands whose external outcome can be uncertain.

## 2.7 Internationalisation and localisation

Launch user-interface languages are English and Hindi. The catalogue/search layer supports the approved Devanagari and Latin-script aliases listed in the Search vocabulary. Tamil/Kannada terms may be added only as curated aliases; this does not imply full UI localization for those languages. All user-facing text uses keyed resource bundles (i18next-compatible JSON resources), not inline literals. Locale selection is explicit or follows device preference with an in-app override. Normalize input to Unicode NFC; preserve original user-entered text for audit/display where required. Search normalizes case/whitespace and uses a curated transliteration/synonym map; do not assume automatic transliteration translates arbitrary words. Ambiguous terms require review. Store timestamps in UTC; render dates/times in Asia/Kolkata unless a workflow declares another timezone. Format numbers and INR amounts using locale-aware formatting while API money remains integer paise.

## 2.8 Minimum app version and API compatibility

GET /api/v1/app-config returns platform, app version policy, minimumSupportedVersion, recommendedVersion, upgradeMode (NONE, SOFT, HARD), effectiveAt and a help URI. A version below minimumSupportedVersion is blocked from authenticated mutation routes with 426 UPGRADE_REQUIRED; public health and app-config remain available. A soft upgrade is dismissible until the configured effective time; a hard upgrade is not. The API accepts only declared major versions in the path (/api/v1); v1 changes are additive and breaking changes require /api/v2. Clients must tolerate unknown enum values using a safe fallback, never success. App version enforcement is server-side and cannot be bypassed by changing a client header.

## 2.9 Meilisearch CE posture and fallback

Meilisearch Community Edition is accepted as a private single-node, non-critical search projection for launch. It is not a database, transactional dependency or HA cluster; do not place multiple CE nodes behind a load balancer. If unavailable, full-text search returns 503 SEARCH_UNAVAILABLE while category browsing and direct product detail use PostgreSQL-backed paths; checkout, payment, orders and fulfilment remain available. \[ASSUMPTION — requires confirmation\] Rebuild target is \<= 4 hours from a verified PostgreSQL snapshot/event replay, with an operational restore rehearsal before launch. Alert when commit-to-index lag p95 exceeds 60 seconds for 5 minutes, any product remains unsynced for 5 minutes, or task failures exceed 1% over 5 minutes. Hourly DB/index reconciliation repairs drift; use shadow-index build and atomic swap. Search projection contains no restricted personal, bank, KYC or supplier-cost fields.

## 2.10 Worker and queue mapping

Queue names below are logical names to be provisioned in each environment. Each queue has a dedicated DLQ, redrive policy, encryption, least-privilege IAM and visible age/depth metrics. SQS Standard is at-least-once; consumers are idempotent and aggregate-version-aware.

| **Worker service**            | **Consumed queue(s)**                                                    | **Event / command types**                                                      | **Initial concurrency**                              | **Autoscaling metric**                                               | **DLQ behaviour**                                                                             |
|-------------------------------|--------------------------------------------------------------------------|--------------------------------------------------------------------------------|------------------------------------------------------|----------------------------------------------------------------------|-----------------------------------------------------------------------------------------------|
| worker-payment-webhooks       | q-payment-webhooks                                                       | razorpay.payment.\*, payment.captured/failed/refund webhook intake             | 2–10 tasks; 5 concurrent messages/task               | ApproximateNumberOfMessagesVisible + age; scale on oldest age \> 30s | Never drop; alert P1/P2, retain inbox, operator replay with same eventId                      |
| worker-payment-reconciliation | q-payment-reconciliation                                                 | payment.status_reconcile, provider-order-unknown, capture-unknown              | 1–4 tasks; 2 jobs/task                               | Visible messages + age; scheduled run lag                            | Quarantine unknown outcomes; no new charge; manual Finance exception                          |
| worker-payout-reconciliation  | q-payout-reconciliation                                                  | payout.status_reconcile, payout.submission_unknown                             | 1–3 tasks; 1 payout/task                             | Oldest age + pending payouts age                                     | Finance-owned DLQ; replay requires dual-control and idempotency preservation                  |
| worker-delivery-events        | q-delivery-events                                                        | shipment.created, tracking events, obd.accepted/refused                        | 2–8 tasks; 5 messages/task                           | Visible messages + age; OBD backlog alarm                            | Retain signed payload reference; no delivery acceptance on failed evidence; controlled replay |
| worker-search                 | q-search-indexing                                                        | catalogue.product_published/unpublished, price/availability projection updates | 1–4 tasks; 10 projection messages/task               | Queue age + Meilisearch task backlog + index lag                     | Retry transient, DLQ permanent schema/task errors; reconcile from DB                          |
| worker-documents              | q-document-scan                                                          | upload.completed, document.scan_requested                                      | 1–4 tasks; 2 scan jobs/task                          | Queue age + scanner CPU + quarantine age                             | Fail closed: document remains QUARANTINED; no reviewer access; security alert                 |
| worker-notifications          | q-notifications-priority, q-notifications-bulk                           | OTP, transactional SMS/email/push, notification intents                        | 2–10 tasks; 10 messages/task; separate priority pool | Queue age per priority + provider error rate                         | OTP queue DLQ is high severity; bounded retries; do not expose OTP in logs                    |
| worker-analytics              | q-analytics-projections                                                  | domain events for dashboards/read models                                       | 1–4 tasks; 20 events/task                            | Queue age + projection lag                                           | Non-critical DLQ; replay preserves original event identity                                    |
| worker-outbox-dispatcher      | No SQS input; polls platform.outbox_event and publishes to mapped queues | All committed outbox events                                                    | 2 replicas with DB lease/claim; batch 100            | Oldest unpublished outbox age + publish error rate                   | Rows remain unpublished until delivered; alert at 10m, preserve eventId                       |

Initial concurrency values are starting safeguards \[ASSUMPTION — requires confirmation\] and must be tuned by load tests and provider quotas. Financial queue workers use one in-flight operation per payment/payout aggregate and database uniqueness to prevent duplicate effects.

# 3. Registration and progressive profiling

## 3.1 Product decision: collect the minimum data at the right time

The design uses progressive profiling. A person should be able to browse public catalogue content without creating an account. Authentication is required for placing orders and for all Seller operations. Buyer data needed for delivery is requested at checkout, while business/compliance data is requested only when the product, category, tax or operating rules require it.

## 3.2 Buyer registration: minimum viable profile

### Step 0 - Guest browsing

Allowed without login: - Public published categories and product details. - Search and public availability indications. - App configuration and serviceability/pincode discovery where supported.

Not allowed without authenticated Buyer identity: - Create/modify a cart where user persistence is required. - Save address or business profile. - Create checkout quote/order/payment intent. - View orders, invoices, complaints or packaging call requests.

### Step 1 - Phone authentication

| **Field**              | **Required?**                                                         | **Validation**                                                                   | **Storage/handling**                                                      |
|------------------------|-----------------------------------------------------------------------|----------------------------------------------------------------------------------|---------------------------------------------------------------------------|
| Mobile number          | Yes                                                                   | E.164 normalized; India country code at launch; duplicate/account recovery rules | Cognito verification plus protected internal lookup; never log full value |
| OTP                    | Yes for verification                                                  | Short validity, attempt cap, resend cooldown, velocity controls                  | Managed by identity/auth provider; never store plaintext OTP              |
| Terms version          | Yes                                                                   | Exact published version accepted                                                 | Store acceptance event and timestamp                                      |
| Privacy notice version | Yes                                                                   | Exact published notice presented                                                 | Store notice/acknowledgement evidence according to approved legal basis   |
| Marketing consent      | No                                                                    | Separate, optional, unticked by default                                          | Separate purpose-specific consent record                                  |
| Display name           | Required before first order; may be deferred until profile completion | 2-100 characters; Unicode; trim/control-character validation                     | Profile field                                                             |
| Email                  | Optional at registration                                              | Validated if provided                                                            | Optional verified contact; not a blocker for sign-up                      |

**Registration screens:** 1. Enter phone number and choose country code (India default). 2. Request OTP with resend timer and anti-abuse controls. 3. Verify OTP. 4. Create internal user profile and grant Buyer role only when the user selects/starts Buyer mode. 5. Ask for display/contact name before first order if not already present.

Do not ask for date of birth, gender, occupation, Aadhaar, PAN, GSTIN or FSSAI simply to create a Buyer login.

### Step 2 - Buyer business profile (progressive)

| **Field**           | **When required**                                  | **Notes**                                                                                                              |
|---------------------|----------------------------------------------------|------------------------------------------------------------------------------------------------------------------------|
| Business/trade name | Before first B2B checkout                          | Required for B2B account identity and order documentation; allow an owner-operated shop name                           |
| Business type       | Before first B2B checkout                          | Configurable options such as retailer, wholesaler, restaurant, institution; do not invent eligibility rules in code    |
| Contact person name | Before first order                                 | May default from profile name; editable                                                                                |
| Contact mobile      | Required if different from verified account number | Verify changes before using for order/OTP workflows                                                                    |
| GSTIN               | Conditional                                        | Required only when approved tax/legal configuration or product flow requires it; validation via approved service/rules |
| Buyer FSSAI details | Conditional                                        | Collect only when a product/category/business rule requires it                                                         |
| Billing address     | When invoicing requires it                         | Capture separately from shipping address if needed                                                                     |
| Email for invoice   | Conditional/optional                               | Required only if the configured invoice/communication flow needs it                                                    |

### Step 3 - Delivery address at first checkout

Required fields: - Recipient/contact name. - Recipient phone (default verified account phone; allow a separately verified recipient contact only if policy requires). - Flat/door/building and street/locality. - City/town, state and PIN code. - Country (IN at launch).

Optional fields: - Landmark, delivery instructions, address label, geolocation coordinates.

Before quote creation, the backend verifies serviceability and mandatory OBD capability for the destination PIN code. Do not expose Seller address book details to Buyer. Do not expose the Buyer address book to Seller; only the shipment-scoped carrier label/reference is disclosed.

### Buyer data lifecycle

    GUEST
      -> PHONE_ENTERED
      -> OTP_VERIFIED
      -> USER_PROFILE_CREATED
      -> BUYER_ROLE_ACTIVE
      -> BUSINESS_PROFILE_PARTIAL
      -> BUSINESS_PROFILE_COMPLETE (before B2B checkout)
      -> ADDRESS_ADDED (before checkout)
      -> ELIGIBLE_TO_CHECKOUT (subject to all policy checks)

The UI may show a profile-completion indicator, but incomplete optional profile fields must not block unrelated browsing.

The Buyer business profile is created in the same database transaction as an authorized Buyer role grant, with status `INCOMPLETE`. HTTP `GET /api/v1/buyers/me` is read-only and must not create or update the profile. If the Buyer grant exists but the profile row is missing, the API returns `404` with code `PROFILE.NOT_PROVISIONED`. Ordinary Buyer `PATCH` may update display fields only; it must not change `profile_status`.

OTP delivery is implemented through the Identity/SMS provider port. For live OTP and transactional SMS, the legal sender must complete the applicable DLT entity, header and content-template process; this is a production gate, not a client-side setting. See §3.11 and P-08.

Buyer registration, OTP request/verify, account recovery and consent endpoints are rate-limited by phone lookup HMAC, IP, device and authenticated user as applicable. The numeric limits and required 429 \`Retry-After\` response are defined in §9.10; clients must not bypass them by changing devices or resending from another screen.

## 3.3 Seller onboarding: guided business workflow

Seller access is a separate role in the same React Native app. A user cannot gain Seller privileges merely by switching a client-side tab. The backend verifies an active Seller role grant and Seller onboarding state.

**Stage 1 - Account:** verified phone, contact person’s name, terms and privacy notice; create Seller profile in `DRAFT`.

The Seller `DRAFT` profile is created in the same database transaction as an authorized Seller role grant. HTTP `GET /api/v1/sellers/me` is read-only and must not create the profile. Seller profile creation does not approve Seller access. An unapproved Seller grant remains fail-closed for Seller APIs.

**Stage 2 - Business identity:** legal business name, trade/display name, business entity type, registered/business address, authorised representative information and operating contact. A Seller may not publish offers while verification is pending.

**Stage 3 - Tax and compliance:** GST details and PAN details as applicable to the actual legal entity/operating model; FSSAI licence only where applicable; other category-specific registrations only from approved compliance rules. Do not invent tax rates, HSN classification, legal seller-of-record or statutory requirements in application code.

**Stage 4 - Brand/catalogue ownership:** brand name, manufacturer details, logo/brand evidence and permission to list products where required. Product/brand moderation remains separate from Seller verification.

Stage 5 - Bank beneficiary: account holder name, account number and IFSC are captured through a secured flow; the platform encrypts bank fields using AWS KMS envelope encryption (AES-256-GCM data key generated per beneficiary version), stores ciphertext plus the encrypted data key and KMS key-version reference, and verifies the beneficiary through the approved provider/bank process. Only a payout-execution worker may decrypt in memory after verified maker/checker approval; Seller and ordinary Admin views remain masked. A bank change creates a new beneficiary version and payout hold. It cannot replace the active payout destination until independent verification and checker approval. See §§3.12 and 13.9.

**Stage 6 - Fulfilment origin:** Seller dispatch address/location, operational contact, pickup hours/cut-off if contractually agreed, and serviceable product/dispatch capabilities. Seller receives shipment-scoped labels only, not Buyer contact/address-book API access.

**Stage 7 - Submit and review:** upload sessions, quarantine, type/size/checksum validation, malware scan, reviewer decision and state history. Only `CLEAN` documents may reach review. Seller state transitions require reviewer/actor and reason.

Seller lifecycle:

    DRAFT -> SUBMITTED -> UNDER_REVIEW
           -> APPROVED | REJECTED | CORRECTION_REQUESTED
    CORRECTION_REQUESTED -> SUBMITTED
    APPROVED -> SUSPENDED | BLOCKED | REVERIFICATION_REQUIRED

A suspended/blocked Seller immediately loses the relevant offer/listing and procurement permissions. Search removal and catalogue consequences happen through events, not cross-module direct writes.

## 3.4 Admin provisioning

There is no public Admin registration endpoint. Admin accounts are provisioned by an authorized platform owner through a controlled process, with identity verification, MFA enrollment, role assignment, manager/owner approval where policy requires and immutable audit. A Super Admin cannot self-approve high-risk financial activity.

## 3.5 Registration API contracts

| **Method and path**                         | **Purpose**                                              | **Security**                                    |
|---------------------------------------------|----------------------------------------------------------|-------------------------------------------------|
| `POST /api/v1/auth/register`                | Start registration or resolve an existing account safely | Public, rate-limited; avoid account enumeration |
| `POST /api/v1/auth/otp/request`             | Request OTP                                              | Per-phone/IP/device velocity limits             |
| `POST /api/v1/auth/otp/verify`              | Verify OTP and establish authenticated session           | Attempt cap, anti-replay, short-lived challenge |
| `POST /api/v1/auth/refresh`                 | Rotate refresh token                                     | Refresh reuse detection and revocation          |
| `POST /api/v1/auth/logout`                  | Revoke current session                                   | Authenticated                                   |
| `POST /api/v1/session/active-role`          | Switch to granted Buyer/Seller role                      | Backend validates grant; role version changes   |
| `GET /api/v1/me`                            | Current user, safe profile summary and role grants       | Authenticated                                   |
| `GET /api/v1/buyers/me`                     | Read Buyer profile                                       | Buyer ownership; read-only; missing profile is `PROFILE.NOT_PROVISIONED` |
| `PATCH /api/v1/buyers/me`                   | Update Buyer profile                                     | Buyer ownership + optimistic version            |
| `GET /api/v1/sellers/me`                    | Read Seller profile                                      | Approved Seller grant; read-only; missing profile is `PROFILE.NOT_PROVISIONED` |
| `POST /api/v1/sellers/me/onboarding/submit` | Submit Seller onboarding                                 | Seller role + clean required docs               |

Example OTP request (the API must not return whether a phone number belongs to an existing account):

    {
      "phoneNumber": "+91XXXXXXXXXX",
      "purpose": "LOGIN"
    }

Example safe session response:

    {
      "data": {
        "userId": "019...",
        "availableRoles": ["BUYER", "SELLER"],
        "activeRole": "BUYER",
        "profileCompletion": "BASIC_COMPLETE"
      },
      "meta": { "requestId": "019..." }
    }

Do not return access tokens in URLs, logs, analytics or deep links. Mobile stores refresh/session material only in iOS Keychain or Android Keystore-backed secure storage. Token lifetime, rotation, revocation, active-role and Admin step-up are fixed in §3.8; these settings are mandatory deployment configuration, not a per-client choice.

## 3.6 Complete OTP request and verification contracts

OTP purpose values are enumerated in §3.7. OTP values are generated and verified by the configured identity/SMS provider; platform challenge metadata is persisted without plaintext OTP. Request is non-enumerating: the same HTTP status and response shape are returned whether the phone is new, existing, suspended or not eligible. Delivery/provider failure is represented as a generic accepted challenge plus internal operational telemetry where safe.

### POST /api/v1/auth/otp/request

Headers: X-Request-Id, X-Correlation-Id, Idempotency-Key; Content-Type: application/json. Rate limits in §9.10. Request body:

    {
      "phoneNumber": "+91XXXXXXXXXX",
      "purpose": "LOGIN",
      "deviceRegistrationId": "019...",
      "clientRequestNonce": "base64url-random-32-bytes"
    }

Successful non-enumerating response (202 Accepted):

    {
      "data": {
        "challengeId": "019...",
        "challengeToken": "opaque-signed-one-time-token",
        "purpose": "LOGIN",
        "expiresAt": "2026-12-20T10:05:00Z",
        "resendAvailableAt": "2026-12-20T10:00:30Z",
        "attemptsRemaining": 5,
        "deliveryState": "REQUEST_ACCEPTED"
      },
      "meta": { "requestId": "019...", "serverTime": "2026-12-20T10:00:00Z" }
    }

The challenge token is opaque, signed, purpose-bound, phone-hash-bound, device-bound and single-use. Do not return whether the account exists. The OTP itself is not returned.

### POST /api/v1/auth/otp/verify

Request body:

    {
      "challengeId": "019...",
      "challengeToken": "opaque-signed-one-time-token",
      "otp": "123456",
      "antiReplayToken": "one-time-server-bound-nonce",
      "deviceRegistrationId": "019..."
    }

On valid proof, atomically consume the challenge, verify purpose and device binding, exchange the identity-provider result for the application session and return safe profile/role metadata. Response body:

    {
      "data": {
        "userId": "019...",
        "sessionId": "019...",
        "availableRoles": ["BUYER"],
        "activeRole": "BUYER",
        "accessToken": "<returned only in TLS response body to mobile client>",
        "idToken": "<returned only in TLS response body to mobile client>",
        "refreshToken": "<secure-storage only>",
        "expiresInSeconds": 600,
        "profileCompletion": "BASIC_COMPLETE"
      },
      "meta": { "requestId": "019..." }
    }

| **Error code**             | **HTTP** | **Meaning / client behaviour**                                                                                |
|----------------------------|----------|---------------------------------------------------------------------------------------------------------------|
| AUTH.CHALLENGE_INVALID     | 400      | Generic invalid challenge/OTP response; do not disclose account state                                         |
| AUTH.CHALLENGE_EXPIRED     | 410      | Challenge expired; restart request after cooldown                                                             |
| AUTH.OTP_ATTEMPTS_EXCEEDED | 429      | Challenge consumed/locked; Retry-After included                                                               |
| AUTH.OTP_RATE_LIMITED      | 429      | Per-phone/IP/device throttle; Retry-After included                                                            |
| AUTH.DEVICE_MISMATCH       | 401      | Device binding mismatch; generic safe message; security event emitted                                         |
| AUTH.PURPOSE_MISMATCH      | 400      | Challenge purpose differs from requested operation                                                            |
| AUTH.REPLAY_DETECTED       | 409      | Nonce/challenge already consumed; no session issued                                                           |
| AUTH.DELIVERY_UNAVAILABLE  | 202      | Challenge remains pending/failed internally; do not reveal account existence; client may retry after cooldown |

\[ASSUMPTION — requires confirmation\] Challenge TTL = 5 minutes, resend cooldown = 30 seconds, maximum 5 verification attempts per challenge; limits are enforced atomically in the identity provider/platform and backed by phone/IP/device velocity checks. Never store or log OTP plaintext.

## 3.7 OTP purpose, device binding and number-takeover controls

| **Purpose enum**      | **Allowed operation**               | **Additional guard**                                                                       |
|-----------------------|-------------------------------------|--------------------------------------------------------------------------------------------|
| REGISTER              | Create identity / first session     | New-account fraud velocity; phone proof required                                           |
| LOGIN                 | Authenticate an existing identity   | Generic anti-enumeration behaviour                                                         |
| STEP_UP               | High-risk action confirmation       | Recent MFA/OTP and explicit action binding                                                 |
| PHONE_CHANGE          | Change verified account phone       | Verify old channel where available and new number; delayed activation                      |
| ACCOUNT_RECOVERY      | Recover account access              | Risk review; revoke prior refresh sessions after completion                                |
| SELLER_CONTACT_VERIFY | Verify Seller operational contact   | Must not change login phone or payout beneficiary                                          |
| OBD_DELIVERY          | Delivery OTP as part of carrier OBD | Separate domain challenge; not a Cognito login factor; carrier agent verification required |

Device binding uses an app-generated asymmetric key pair; private key remains in OS secure hardware-backed storage where available. Device registration stores public-key thumbprint, platform, app version, last-seen time and risk signals; OTP challenge is bound to deviceRegistrationId and one-time nonce. Do not use IMEI or invasive device identifiers as primary identity.

SIM-swap/recycled-number mitigation: use provider/carrier risk signals only where contractually available; block phone change/account recovery and high-risk payout/bank actions during a risk window; require re-authentication and notify previously verified channels. \[ASSUMPTION — requires confirmation\] Apply a 72-hour cooling period after a detected SIM-swap or recovered-number event for sensitive changes; maintain manual support review where carrier signals are unavailable. Recycled-number takeover additionally requires account inactivity/reassignment review, identity proof against existing account recovery policy, session revocation and contact-channel notification. Provider and data access remain pending.

## 3.8 Cognito token and Admin step-up policy

| **Setting**                    | **Mobile Buyer/Seller**                                                                                                                       | **Admin website**                                                                                                                |
|--------------------------------|-----------------------------------------------------------------------------------------------------------------------------------------------|----------------------------------------------------------------------------------------------------------------------------------|
| Access token                   | 10 minutes                                                                                                                                    | 10 minutes; server-side BFF does not expose to browser JS                                                                        |
| ID token                       | 10 minutes; identity claims only                                                                                                              | 10 minutes, server-side only                                                                                                     |
| Refresh token maximum lifetime | 30 days, rotating                                                                                                                             | 8 hours maximum session; server-side session renewal requires MFA policy                                                         |
| Refresh rotation               | Enabled; new token per refresh; reuse detection revokes the device session family                                                             | Admin BFF session rotates; refresh token held server-side only                                                                   |
| Idle timeout                   | No app idle extension beyond refresh policy; step-up for sensitive actions                                                                    | 15 minutes idle                                                                                                                  |
| Absolute session lifetime      | 30 days subject to risk/re-authentication                                                                                                     | 8 hours; re-authenticate and MFA next session                                                                                    |
| Revocation                     | Logout, recovery, account suspension, role grant revocation, suspicious device, security incident                                             | Logout, MFA reset, Admin removal, role/permission change, incident                                                               |
| Active role                    | Token includes activeRole + roleVersion as a hint; backend checks active DB role grant/version on every protected mutation and sensitive read | Role/permission checked server-side on every request; session-bound grants                                                       |
| Step-up                        | Re-authentication/OTP for phone change and risk-based sensitive actions                                                                       | Fresh MFA within 5 minutes plus action confirmation for payout approval, refund approval, bank reveal/change, role/config change |

\[ASSUMPTION — requires confirmation\] Cognito User Pool app-client configuration must enforce the lifetimes and rotation above in each environment. Refresh reuse detection revokes the entire refresh-token family and emits security.session_reuse_detected. Admin access is separate from mobile role context; no Buyer/Seller token may be promoted into Admin access. The Admin BFF uses Secure, HttpOnly, SameSite cookies, CSRF protection and server-side session storage. Active-role claim is never sufficient authority; DB grant/version is authoritative.

## 3.9 Account deletion, consent withdrawal and account recovery

| **Method / path**                                        | **Access**                                           | **Purpose and response**                                                                           |
|----------------------------------------------------------|------------------------------------------------------|----------------------------------------------------------------------------------------------------|
| POST /api/v1/me/deletion-requests                        | Authenticated Buyer/Seller; recent re-authentication | Create deletion request; 202 + requestId + status; do not delete immediately                       |
| GET /api/v1/me/deletion-requests/{requestId}             | Request owner / Privacy Officer                      | Read status, verification, legal-hold and completion summary                                       |
| POST /api/v1/me/consent-withdrawals                      | Authenticated user                                   | Withdraw specified optional purpose consent; immediate preference effect; returns consent event ID |
| POST /api/v1/auth/recovery/start                         | Public, rate-limited                                 | Start account recovery; non-enumerating response                                                   |
| POST /api/v1/auth/recovery/verify                        | Challenge-bound requester                            | Verify recovery proof; rotate/revoke sessions and update trusted device state                      |
| POST /api/v1/admin/privacy-requests/{requestId}/decision | Privacy Officer, step-up                             | Approve, reject, defer for legal hold with reason and audit                                        |

Erasure model: soft-delete is not the final privacy outcome. On an approved request, Identity marks the account DELETION_PENDING, revokes sessions and disables further optional processing. A background privacy workflow checks legal holds, dispute/financial requirements and dependencies; it then pseudonymizes/scrubs direct identifiers from systems where deletion is permitted, tombstones the subject/resource mapping to prevent re-registration or replay abuse where lawful, and propagates deletion/suppression events to search, caches, analytics and notification systems. Financial journal integrity and mandatory accounting/dispute evidence are retained only for the approved period and access remains restricted. No blind cascading hard delete.

\[PENDING — OWNER: Privacy Officer / Legal Counsel — DUE: DATE TBD — escalate to Privacy Officer\] Define lawful bases, retention exceptions, response SLA, grievance handling and exact anonymization/deletion schedule before enabling destructive erasure in production. \[ASSUMPTION — requires confirmation\] Passwordless is the launch authentication model; no password fallback is implemented. Account recovery uses verified phone challenge plus risk review and optional support-led proofing, not a static security question.

## 3.10 Consent and notice evidence

| **Column**               | **Type / rule**                                   | **Purpose**                                                                                           |
|--------------------------|---------------------------------------------------|-------------------------------------------------------------------------------------------------------|
| consent_id               | UUIDv7 PK                                         | Immutable consent evidence ID                                                                         |
| user_id                  | UUID, nullable only for pre-auth session evidence | Subject identity                                                                                      |
| purpose_code             | VARCHAR enum                                      | TRANSACTIONAL_PROCESSING, MARKETING, ANALYTICS_OPTIONAL, LOCATION, CALL_PARTICIPATION, OTHER_APPROVED |
| consent_state            | GRANTED / WITHDRAWN / ACKNOWLEDGED                | Explicit recorded action                                                                              |
| terms_version            | VARCHAR, nullable by purpose                      | Exact terms version accepted                                                                          |
| privacy_notice_version   | VARCHAR, not null when notice presented           | Exact privacy notice version                                                                          |
| consent_template_version | VARCHAR, nullable                                 | Registered SMS/consent template reference where applicable                                            |
| captured_at              | TIMESTAMPTZ UTC                                   | Event time                                                                                            |
| ip_hash                  | BYTEA                                             | Keyed/hash network evidence; do not store raw IP here                                                 |
| device_ref               | UUID / pseudonymous device ID                     | Device evidence                                                                                       |
| evidence_ref             | UUID/object metadata reference                    | Immutable supporting evidence reference                                                               |
| created_by               | user/system actor reference                       | Actor attribution                                                                                     |

Create \`consent.granted\`, \`consent.withdrawn\`, \`terms.accepted\` and \`privacy_notice.acknowledged\` events. Consent is purpose-specific, versioned and separate from the legal basis needed for essential order processing. Marketing consent is optional, unticked by default and withdrawal must stop future marketing dispatches once the event is committed; already legally required transactional notices are not treated as marketing. Consent events are append-only; correction is a superseding event.

## 3.11 SMS provider and TRAI DLT production gate

Identity and Notification modules depend on an internal SmsProviderPort. The concrete SMS supplier is not selected in this LLD. Selection criteria: India delivery coverage, OTP/transactional route support, DLT integration, delivery receipts, rate controls, security attestations, data-processing terms, support SLA and test environment. \[PENDING — OWNER: Procurement Lead + Platform Operations — DUE: DATE TBD — escalate to CTO/Procurement\] Select and contract the provider before production SMS.

Before production bulk/transactional communication, the legal entity acting as sender must complete the applicable TRAI/TCCCPR DLT requirements with its Access Provider: Principal Entity registration, header/sender-ID assignment, content-template registration, transmission of required PE/header/template identifiers, and consent template/acquisition where applicable. The legal entity is the owner of registrations; Platform Operations owns template implementation and provider configuration; Legal/Telecom Compliance validates applicability and evidence. Store PE ID, header, template ID, approval status and effective date in controlled configuration. No live SMS/OTP is enabled until provider and DLT approvals are evidenced. This section records process controls only, not legal interpretation.

\[PENDING — OWNER: Legal Entity Authorised Signatory / Telecom Compliance — DUE: DATE TBD — escalate to COO\] Provide the sender legal entity and complete DLT registration evidence. See production gate P-08.

## 3.12 Bank beneficiary encryption and change-hold procedure

Bank data is encrypted with AWS KMS envelope encryption. For each beneficiary version, the payout service calls KMS GenerateDataKey using an approved symmetric KMS key; AES-256-GCM encrypts the account number and other restricted bank fields with the beneficiary ID/version as authenticated additional data. Store ciphertext, nonce/tag, encrypted data key and KMS key ARN/version. Plaintext data key is cleared from memory after use. No PAN, full account number or decrypted bank data is returned to Seller/Admin read DTOs.

Key custodian: Cloud/Platform Security owns KMS key policy, rotation and recovery; Finance does not administer KMS keys. \[ASSUMPTION — requires confirmation\] Enable automatic annual KMS key rotation where supported by the selected key type and rotate immediately after compromise or custodian change; historical ciphertext remains decryptable through the key material/version retained by KMS. Decryption path: only the payout execution worker role may call KMS Decrypt after verifying a committed payout approval, current beneficiary version, hold clearance, allow-listed payout destination and operation ID. Decrypt only in process memory; never log or persist plaintext.

Bank-change dual control: Seller submits a new beneficiary version with step-up; Payout Operations verifies the independent beneficiary validation evidence; Finance Checker (not the Maker or same actor) approves the new version after verification. \[ASSUMPTION — requires confirmation\] Apply an immediate hold to all not-yet-submitted payouts for that Seller and a 72-hour cooling-off period after new-beneficiary verification; release only after the period expires, Seller notification has been delivered, no fraud/compliance flags remain, and Finance Checker approves release. Cancel the change and retain the previous active version on verification mismatch, suspected fraud, failed step-up, Seller cancellation before activation, or checker rejection.

In-flight payouts retain the immutable beneficiary version and provider reference used at submission; never redirect or mutate a submitted payout. Reconcile to final state. If the payout is still cancellable under the verified provider contract, use a controlled cancel command; otherwise raise a Finance/security exception and contact the provider through its approved operations channel. Break-glass is restricted to Security Incident Commander + Finance Head (two-person approval), expires after 30 minutes \[ASSUMPTION — requires confirmation\], and emits security.break_glass_granted, bank_data.decrypt_authorized and payout.beneficiary_hold_override audit events with ticket, reason, approvers and scope. Access is revoked and reviewed after action.

# 4. Admin portal: roles, screens and data visibility

## 4.1 Admin design principle

Admin is an operational control plane, not a screen that exposes every database field to every employee. Use least privilege, purpose limitation, field-level redaction, case assignment and audit. A user may have more than one explicitly granted Admin role, but permissions are evaluated per action and resource.

## 4.2 Admin role catalogue

| **Role**                   | **Main permissions**                                                           | **Must not do**                                                                         |
|----------------------------|--------------------------------------------------------------------------------|-----------------------------------------------------------------------------------------|
| Super Admin                | Manage Admin users, roles and platform configuration                           | Self-approve own high-risk finance operations; casually reveal restricted customer data |
| Buyer Support              | Buyer lookup, order read, create/assign support case, communication            | Read full PAN/bank/KYC documents or mutate payment/ledger state                         |
| Seller Operations          | Seller onboarding queue, operational Seller profile, correction requests       | Approve compliance evidence outside assigned permission                                 |
| Compliance Reviewer        | Review GST/PAN/FSSAI and category-required evidence; approve/reject/correction | Approve supplier payouts or act as Finance Checker                                      |
| Catalogue Manager          | Product/category/media moderation, publication decisions                       | See supplier bank details or alter payments                                             |
| Order/Logistics Operations | PO, dispatch, tracking and shipment exception handling                         | Change payment captured state, ledger or payout status                                  |
| Finance Maker              | Collections/reconciliation, payable review, refund/payout proposals            | Approve own high-risk proposal                                                          |
| Finance Checker            | Independent approval/rejection within limits                                   | Prepare and approve the same proposal                                                   |
| Call Coordinator           | Call requests, scheduling and session coordination                             | Access unrestricted financial and personal records                                      |
| Analyst                    | Approved aggregate/read models and exports                                     | Browse unrestricted row-level PII or financial secrets                                  |
| Security Auditor           | Read audit/security events and evidence of control operation                   | Mutate transactions or erase audit records                                              |
| Executive Read-only        | Approved aggregate dashboard                                                   | View raw KYC documents, full bank details or perform mutations                          |

## 4.3 Admin screens and information architecture

Canonical navigation labels, approved in M0 CONF-08:

1.  **Overview:** order funnel, payment pending/unknown, fulfilment/OBD exceptions, Seller onboarding backlog, complaint SLA, payout queue, queue health and provider status.
2.  **Buyers:** search by Buyer ID, masked phone or approved exact-match lookup; Buyer summary; profile completion; order history; active cases; consent/notification preferences; audit trail.
3.  **Sellers & Verification:** Seller summary; verification lifecycle; document review statuses; offer/stock overview; POs/shipments; payable/payout summary; beneficiary masked details and change requests.
4.  **Products & Catalogue:** product/SKU/category/brand review, image safety and listing decisions.
5.  **Orders & Fulfilment:** order timeline, Seller POs, shipment/AWB, tracking events, OBD evidence state, exceptions, replacement and complaint cases.
6.  **Finance:** collection reconciliation, refund cases, payable register, payout maker/checker queues, beneficiary verification and bank reconciliation.
7.  **Calls & Support:** packaging inspection slot proposals, attendance and outcomes; support tickets; complaint assignment and SLA queues.
8.  **Reports & Analytics:** versioned metric definitions, date basis, filters, cohorts, rows, aggregates and export jobs.
9.  **Risk, Access & Settings:** global restriction/block views, Admin users/roles, permissions, audit/security events, break-glass history, failed authentication, policy denials, queue/DLQ dashboards, provider health, search health/reindex, operation jobs and feature flags.

Capability mapping from the earlier screen names: Operations Dashboard → Overview; Buyer Management → Buyers; Seller Management → Sellers & Verification; Catalogue Moderation → Products & Catalogue; Cases remain available from Orders & Fulfilment and Calls & Support; Audit & Security and Platform Operations remain separately permissioned inside Risk, Access & Settings. §4.8 field, masking, action and audit contracts remain authoritative for every screen.

## 4.4 Buyer Admin data: default vs restricted reveal

| **Data field/group**                   | **Default Admin view**                                              | **Reveal permissions / conditions**                                                                                |
|----------------------------------------|---------------------------------------------------------------------|--------------------------------------------------------------------------------------------------------------------|
| Buyer ID, display name, account status | Visible to authorized Buyer Support                                 | Normal support permission                                                                                          |
| Phone number                           | Masked                                                              | Full reveal requires explicit contact-data permission, assigned case/order context and reason; audit it            |
| Email                                  | Masked                                                              | Contact-data permission and purpose                                                                                |
| Business name/type                     | Visible to Buyer Support where needed                               | Restricted legal/business fields require role-specific access                                                      |
| GSTIN/PAN/FSSAI                        | Status + masked identifier only                                     | Compliance Reviewer, relevant case assignment and audited purpose                                                  |
| Delivery address                       | City/PIN or masked address summary                                  | Full address only to authorized order/logistics role for a shipment they are handling; never general browse/export |
| Order history                          | Summary by default                                                  | Full line/order details for assigned support or finance purpose                                                    |
| Payment details                        | Internal payment reference, amount, state, timestamps; no card data | Finance permission for reconciliation; never show PAN/CVV or payment secrets                                       |
| Complaints/evidence                    | Case status and summary                                             | Assigned case owner sees only evidence necessary to resolve case                                                   |
| Usage/analytics                        | Aggregate counters                                                  | Analyst sees approved aggregate/read models only                                                                   |

## 4.5 Seller Admin data: default vs restricted reveal

| **Data field/group**            | **Default Admin view**                          | **Reveal permissions / conditions**                                                                                               |
|---------------------------------|-------------------------------------------------|-----------------------------------------------------------------------------------------------------------------------------------|
| Seller ID, display name, status | Visible to Seller Ops and relevant Admin roles  | Normal operational permission                                                                                                     |
| Legal business name/entity type | Visible to Seller Ops/Compliance as necessary   | Purpose scoped; changes audited                                                                                                   |
| Phone/email                     | Masked                                          | Contact-data permission + reason + case/order context                                                                             |
| GST/PAN/FSSAI                   | Verification status + masked identifier         | Compliance Reviewer only; view/download audited                                                                                   |
| Document files                  | Metadata, scan and review status                | Clean document only; purpose-based short-lived view URL; access audit                                                             |
| Bank beneficiary                | Bank name/status and last four digits only      | Restricted Finance permissions; full details ordinarily never displayed after capture; any reveal must be exceptional and audited |
| Supplier purchase cost          | Not visible to Buyer Support or Catalogue roles | Finance/authorized Procurement roles only                                                                                         |
| POs, dispatch and tracking      | Operational summary                             | Assigned Seller/Logistics scope                                                                                                   |
| Payables and payouts            | Status/summary                                  | Finance role; seller’s own app sees safe masked payout details                                                                    |

## 4.6 Buyer/Seller 360 view components

**Buyer 360:** identity summary; profile status; masked contact; business profile flags; address count and default delivery area; order summary; payments/refunds summary; open complaints; notification preference; last activity; audit link. No unrestricted full address or card information.

**Seller 360:** business summary; verification status; document checklist; category eligibility flags; listing count; offer/stock summary; PO/dispatch summary; payable status; payout status; beneficiary version/status/masked details; bank-change hold; audit link. Raw KYC/bank documents are not included in the overview payload.

## 4.7 Field-level permission implementation

- Use explicit response DTOs per role/view, not generic entity serialization.
- Implement a `DataDisclosurePolicy`/`SensitiveFieldPolicy` that evaluates actor role, assigned case, resource scope, purpose code and step-up state.
- Full reveal is a separate audited command, not an incidental effect of loading a detail page.
- Audit `actorId`, role, target resource, fields disclosed, reason code, timestamp, request/correlation ID and outcome. Do not copy sensitive plaintext into the audit record.
- Export endpoints re-evaluate the same policy for every row and enforce approval/quotas/watermark. Never trust a UI-only hidden column.

## 4.8 Admin screen-level information architecture and audit

Every screen is backed by a screen-specific response DTO and permission policy. “Fields shown” means safe default fields. Any restricted reveal is a separate endpoint requiring purpose, reason, resource scope and audit. The screen names below are capability contracts. Their canonical navigation placement is defined in §4.3: Operations dashboard is Overview; Buyer and Seller search are Buyers and Sellers & Verification; Catalogue moderation is Products & Catalogue; Order & fulfilment is Orders & Fulfilment; Finance screens stay in Finance; Cases & calls are split between Orders & Fulfilment and Calls & Support; Audit & security and Platform operations are separately permissioned inside Risk, Access & Settings.

| **Screen**                   | **Required role / permission**                                                                     | **Fields shown by default**                                                                                                                    | **Masked / redacted**                                                                   | **Actions**                                                                                                                | **Audit event**                                                                                   |
|------------------------------|----------------------------------------------------------------------------------------------------|------------------------------------------------------------------------------------------------------------------------------------------------|-----------------------------------------------------------------------------------------|----------------------------------------------------------------------------------------------------------------------------|---------------------------------------------------------------------------------------------------|
| Operations dashboard         | Ops Dashboard Read                                                                                 | Counts, trend windows, order/payment/OBD exception age, queue depth, provider health                                                           | No names, phone, address, bank, KYC, payment credentials                                | Filter by region/status; drill to permissioned resource                                                                    | admin.dashboard.view                                                                              |
| Buyer search / Buyer 360     | Buyer Support: buyer.read; case assignment                                                         | Buyer ID, display name, status, profile completeness, business type, address count, order/case summary                                         | Phone/email, GSTIN/PAN/FSSAI, full address, evidence, payment secrets                   | Open assigned case; contact reveal via separate command                                                                    | admin.buyer.view; data.disclosure.requested                                                       |
| Seller search / Seller 360   | Seller Operations: seller.read                                                                     | Seller ID/name/status, verification, checklist, listing count, PO/dispatch summary, payable/payout summary                                     | Phone/email, GST/PAN/FSSAI identifiers, raw documents, full bank account, supplier cost | Request correction; assign review; open document viewer under role                                                         | admin.seller.view                                                                                 |
| Compliance queue             | Compliance Reviewer: compliance.case.read/update                                                   | Case ID, entity type, rule version, document type/status, expiry, reviewer/SLA                                                                 | Unrelated profile fields; bank credentials; unrelated orders                            | Approve/reject/correction with reason; request evidence                                                                    | compliance.decision.recorded                                                                      |
| Restricted document viewer   | Compliance Reviewer: document.view; assigned case; step-up as policy                               | Document metadata, scan verdict, checksum, status, relevant subject/case                                                                       | Download bytes by default; unrelated documents; full values in export                   | Short-lived view URL; record review outcome                                                                                | document.view.authorized; document.downloaded                                                     |
| Catalogue moderation         | Catalogue Manager: catalogue.moderate                                                              | Product/SKU, category, public media derivatives, description, moderation status                                                                | Seller bank/KYC, supplier purchase cost, Buyer PII                                      | Publish/reject/unpublish with reason                                                                                       | catalogue.moderation.decision                                                                     |
| Order & fulfilment           | Order/Logistics Ops: order.read + assigned shipment                                                | Order number, items, seller PO IDs, status timeline, AWB/tracking, OBD evidence state                                                          | Buyer full phone/address except shipment-scoped handling; payment secrets               | Handle exception; carrier retry; OBD review; no payment mutation                                                           | fulfilment.exception.action                                                                       |
| Collections / reconciliation | Finance: collections.read/reconcile                                                                | Internal payment ID, provider refs, amountMinor, currency, capture/refund state, settlement/bank match                                         | Card data, secret, full Buyer PII, raw provider payload                                 | Match/flag reconciliation; export approved report                                                                          | finance.reconciliation.action                                                                     |
| Refund workbench             | Finance Maker/Checker: refund.propose/approve                                                      | Original payment, refundable balance, case/item scope, reason, tax-document status, attempt timeline                                           | Card data, full contact and address, secret data                                        | Maker proposes; independent Checker approves; retry-review                                                                 | refund.proposed; refund.approved; refund.submitted                                                |
| Payable register             | Finance Maker: payable.read/propose                                                                | Seller ID, PO line, OBD evidence ref, rule version, gross/deduction/net snapshots, holds                                                       | Bank full account, KYC originals, Buyer address book                                    | Recalculate proposal; place/release hold with reason                                                                       | payable.hold.changed; payable.proposed                                                            |
| Payout maker/checker         | Finance Maker / Finance Checker                                                                    | Payout ID, amount, beneficiary version, masked bank suffix, maker/checker, provider status                                                     | Full account number and KMS key material; no same-actor approval                        | Propose, approve/reject, submit after approval, reconcile                                                                  | payout.proposed; payout.approved; payout.submitted                                                |
| Beneficiary change           | Payout Operations + Finance Checker                                                                | Beneficiary version, validation result, masked account, hold start/expiry, status                                                              | Full bank data except worker in-memory decrypt; no ordinary Admin reveal                | Validate, hold, approve activation, reject/cancel                                                                          | beneficiary.change.requested; beneficiary.verified; beneficiary.activated                         |
| Cases & calls                | Case Manager / Call Coordinator                                                                    | Case reason/status/SLA/evidence refs; call slot, attendance and outcome                                                                        | Unrelated Buyer/Seller PII; call recording (disabled) and financial secrets             | Assign, request evidence, decide case; schedule/cancel call                                                                | case.assigned; case.decision; call.slot.changed                                                   |
| Audit & security             | Security Auditor: audit.read                                                                       | Actor, action, target, reason, timestamp, fields disclosed, correlation ID, integrity status                                                   | Secret payloads, plaintext PII, credential material                                     | Search, verify hash chain, export signed manifest                                                                          | audit.search; audit.export                                                                        |
| Platform operations          | Platform Operator: ops.read; Platform Owner for config; Telecom Compliance: sms.dlt.read/configure | Queue age/depth, DLQ count, worker health, search lag, feature flags, app-version policy, DLT PE/header/template status, rate-limit aggregates | User/Buyer/Seller PII, bank data, payment secrets, raw OTP and DLT credentials          | Replay DLQ with approval; change flag with step-up; update approved DLT config and rate policy through controlled workflow | ops.dlq.replay; platform.config.changed; sms.dlt.configuration.changed; rate_limit.policy.changed |

Admin exports repeat authorization for every row and field, use bounded asynchronous jobs, include watermark/filter/approver metadata and reject formula injection. All screen reads that reveal Restricted fields are audited; default masked view alone is not a reveal. Existing §4.2 role catalogue and “Must not do” controls remain authoritative.

# 5. Architecture principles and module boundaries

## 5.1 Backend architecture style

Use a modular monolith with independently deployable API and worker process types from the same codebase. Bounded contexts remain separate in code, schema ownership and event contracts. Do not introduce microservices until measured scaling/team/availability needs justify extraction.

Layering inside every module:

    Presentation (Controller / Webhook Adapter)
            -> Request DTO + validation
            -> Application Use Case / Command Handler
            -> Domain Aggregate / Policy / Domain Service
            -> Repository and Provider Ports
            -> Infrastructure Adapters (TypeORM / SQL / SDK / HTTP)
            -> PostgreSQL / Redis / S3 / SQS / External Provider

Controllers only authenticate/validate/dispatch and serialize. Business rules live in domain/application layers. Infrastructure code does not make policy decisions. Domain objects do not import NestJS, TypeORM, AWS SDK or Razorpay types.

## 5.2 Module ownership

| **Module**    | **Owns**                                                                                                                                                    | **Does not own**                                                   |
|---------------|-------------------------------------------------------------------------------------------------------------------------------------------------------------|--------------------------------------------------------------------|
| Identity      | Internal user mapping, role grants, session audit, Admin identity                                                                                           | Buyer/Seller business profile or provider credentials              |
| Buyer         | Buyer profile, business profile, addresses                                                                                                                  | Order/payment state                                                |
| Seller        | Seller profile, Seller status, Seller memberships if introduced later                                                                                       | Compliance decisions, beneficiary execution                        |
| Compliance    | Verification cases, rules, decisions, document review state                                                                                                 | Physical file bytes; Document owns file metadata/storage lifecycle |
| Catalogue     | Product, SKU, category, SupplierOffer, media metadata                                                                                                       | Inventory ledger, pricing tax snapshots                            |
| Pricing       | Price versions, tax-rule versions, calculation snapshots                                                                                                    | Payment provider status                                            |
| Inventory     | Positions, movements, reservations                                                                                                                          | Cart or order aggregate state                                      |
| Checkout      | Cart, quote and quote lines                                                                                                                                 | Inventory truth or payment truth                                   |
| Orders        | Buyer order, immutable order item snapshot, order state history                                                                                             | Payment status, procurement state, shipment state                  |
| Procurement   | Seller PO, procurement lines, acknowledgements                                                                                                              | Buyer order state or payment state                                 |
| Payments      | Payment intent/attempt, webhook inbox and payment history                                                                                                   | Order status and journal accounting                                |
| Refund        | Refund case and refund attempts (HLD initially lists refund under payments; isolate service/package, schema ownership to be formalized via ADR if separate) | Tax/legal credit-note decision                                     |
| Finance       | Ledger accounts/journals/entries and collection reconciliation                                                                                              | Payout provider execution state                                    |
| Payouts       | Supplier payable/rule versions/beneficiary/payout                                                                                                           | Bank truth without provider/bank evidence                          |
| Logistics/OBD | Shipment, tracking, OBD and evidence refs                                                                                                                   | Buyer address book                                                 |
| Cases         | Complaint, evidence refs, exchange and decision                                                                                                             | Refund execution state                                             |
| Calls         | Call request/session/participants/events                                                                                                                    | Recording by default (disabled)                                    |
| Notifications | Notification intent, templates, preferences, delivery attempts                                                                                              | Business state                                                     |
| Search        | Search projection, vocabulary, sync tasks                                                                                                                   | Catalogue source facts                                             |
| Audit         | Tamper-evident audit chain and security events                                                                                                              | Business aggregate source state                                    |
| Platform      | Outbox, idempotency, operation jobs, feature flags                                                                                                          | Generic dump of domain data                                        |
| Analytics     | Event-fed read models and snapshots                                                                                                                         | OLTP mutation paths                                                |

The HLD schema owner list is authoritative. Where the product needs a future split (for example Refund as its own bounded context), document it as an ADR before moving tables.

## 5.3 Dependency rules

- No circular module dependencies.
- Cross-module calls use exported application ports/facades or published integration events.
- Cross-module writes are prohibited.
- Read model projections may subscribe to events; they cannot decide source-of-truth state.
- Use synchronous owner queries only when a command needs a current authoritative answer; otherwise use events/projections.
- Do not create a shared `CommonService` that becomes a backdoor into every module.

# 6. OOP design and design-pattern allocation

## 6.1 Core OOP rules

- **Encapsulation:** aggregate state changes only through domain methods that enforce invariants.
- **Abstraction:** application services depend on interfaces/ports, not vendor SDK classes.
- **Polymorphism:** provider adapters and rule strategies implement stable contracts.
- **Inheritance:** use sparingly; prefer composition and interfaces.
- **Single Responsibility:** every class has one reason to change.
- **Open/Closed:** add a provider/strategy without rewriting domain use cases.
- **Dependency Inversion:** high-level application/domain rules do not depend on low-level infrastructure.

## 6.2 Pattern usage matrix

| **Pattern**         | **Use in this platform**                             | **Concrete examples**                                                     |
|---------------------|------------------------------------------------------|---------------------------------------------------------------------------|
| Singleton lifecycle | Stateless NestJS providers/shared connection clients | Configuration, clock, stateless calculator, SDK client wrapper            |
| Factory             | Resolve a provider adapter                           | `PaymentGatewayFactory`, `DeliveryProviderFactory`, `CallProviderFactory` |
| Strategy            | Interchangeable business algorithms                  | `TaxCalculationStrategy`, `PayableRuleStrategy`, notification channels    |
| Repository          | Aggregate persistence boundary                       | `OrderRepository`, `PaymentIntentRepository`, `InventoryRepository`       |
| Unit of Work        | Transaction orchestration                            | Inventory reservation and journal posting                                 |
| Adapter             | External system translation                          | Razorpay, RazorpayX, Agora, carrier, S3, Meilisearch                      |
| State Machine       | Guarded lifecycle transitions                        | Order, payment, refund, payout, shipment, Seller verification, call       |
| Specification       | Reusable eligibility policies                        | `SellerCanPublishSpecification`, `PayableEligibleSpecification`           |
| Domain Event        | Business fact publication                            | `payment.captured`, `obd.accepted`                                        |
| Outbox/Inbox        | Durable event transfer and intake                    | `OutboxDispatcher`, `WebhookInboxService`                                 |
| Facade              | Stable application entry point                       | `CheckoutFacade`, `PaymentOrchestrator`                                   |

## 6.3 Singleton rules

NestJS providers are singleton-scoped by default. Use that lifecycle for stateless services and safely reusable SDK/HTTP clients. Do not manually implement GoF Singleton unless there is a demonstrated need.

**Safe singleton examples:** `SystemClock`, stateless `MoneyCalculator`, validated immutable configuration provider, configured HTTP client, provider factory, metrics exporter.

**Never store as mutable singleton state:** current user, current Seller ID, current request, transaction manager/query runner, idempotency key, order/payment aggregate, authorization result or request-specific tenant context. This avoids cross-request and cross-tenant leakage.

## 6.4 Core domain abstractions

| **Type**            | **Responsibility**                                                                         |
|---------------------|--------------------------------------------------------------------------------------------|
| `Money`             | Integer minor units + currency; safe add/subtract/compare; rejects incompatible currencies |
| `Quantity`          | Positive quantity and unit-of-measure consistency                                          |
| `AddressSnapshot`   | Immutable address snapshot used for a quote/order; PII access-controlled                   |
| `IdempotencyKey`    | Validated key value and scope                                                              |
| `AggregateVersion`  | Optimistic concurrency value                                                               |
| `PaymentIntent`     | Payment state and captured-evidence guard                                                  |
| `BuyerOrder`        | Order state and immutable commercial item snapshots                                        |
| `InventoryPosition` | Available quantity and stock invariants                                                    |
| `SupplierPayable`   | Versioned eligibility/calculation snapshot                                                 |
| `SupplierPayout`    | Proposal, approval and submission lifecycle                                                |
| `Shipment`          | Tracking and OBD lifecycle                                                                 |
| `CallSession`       | Participant membership, time window and Admin presence                                     |

## 6.5 Provider ports and factories

    export interface PaymentGatewayPort {
      createOrder(command: CreateProviderOrder): Promise<ProviderOrderResult>;
      fetchPayment(providerPaymentId: string): Promise<ProviderPaymentSnapshot>;
      verifyCheckoutSignature(input: CheckoutSignatureInput): boolean;
      createRefund(command: CreateProviderRefund): Promise<ProviderRefundResult>;
    }

    @Injectable()
    export class PaymentGatewayFactory {
      constructor(private readonly razorpay: RazorpayPaymentAdapter) {}

      forProvider(provider: PaymentProvider): PaymentGatewayPort {
        switch (provider) {
          case PaymentProvider.RAZORPAY:
            return this.razorpay;
          default:
            throw new UnsupportedProviderError(provider);
        }
      }
    }

The domain layer receives internal normalized values. The Razorpay adapter owns SDK versions, request/response mapping, provider errors, timeouts and provider-reference persistence. Never leak provider SDK DTOs into public API responses.

# 7. Backend code structure and module contracts

## 7.1 Recommended repository layout

    apps/
      api/                         # NestJS API bootstrap
      worker-outbox/
      worker-payment-webhooks/
      worker-reconciliation/
      worker-search/
      worker-notifications/
      worker-documents/
      admin-web/                    # Next.js Admin site
      mobile/                       # React Native Buyer/Seller app
    packages/
      contracts/                    # OpenAPI DTO/event JSON schemas
      domain-kernel/                # Money, IDs, clock interfaces, errors only
      observability/
      test-fixtures/
    services/backend/src/
      config/
      common/                       # Framework plumbing only; no business god-services
      modules/
        identity/ buyer/ seller/ compliance/ catalogue/ pricing/
        inventory/ checkout/ orders/ procurement/ payments/ finance/
        payouts/ logistics/ cases/ calls/ notifications/ search/ audit/ analytics/
      infrastructure/
        database/ redis/ sqs/ s3/ kms/ observability/
        providers/razorpay/ razorpayx/ delivery/ agora/ sms/ ses/ fcm/
      messaging/
        outbox/ inbox/ event-contracts/ consumers/
      test/
        unit/ integration/ contract/ e2e/ security/ load/

## 7.2 Module folder convention

    modules/payments/
      domain/
        aggregates/ payment-intent.aggregate.ts
        entities/ payment-attempt.entity.ts
        value-objects/ captured-evidence.vo.ts
        policies/ payment-transition.policy.ts
        events/ payment-captured.event.ts
        errors/
      application/
        commands/ create-payment-intent.command.ts
        handlers/ create-payment-intent.handler.ts
        use-cases/ verify-checkout-result.use-case.ts
        ports/ payment-gateway.port.ts
        dto/
      infrastructure/
        persistence/ payment-intent.orm-entity.ts
        repositories/ typeorm-payment-intent.repository.ts
        providers/ razorpay-payment.adapter.ts
        mappers/
      presentation/
        controllers/ payments.controller.ts
        webhooks/ razorpay-webhook.controller.ts
        request-dto/ response-dto/
      payments.module.ts

Do not create empty interfaces or layers without a real boundary. Keep simple CRUD code simple, but isolate critical invariants and external dependencies.

## 7.3 Module API policy

- Export only application-level ports/facades and integration event contracts.
- Do not export ORM entities for cross-module use.
- Do not inject another module’s repository.
- Cross-module synchronous reads go through a narrow owner query interface.
- Use integration events for downstream reactions.

## 7.4 Mandatory module contract template

Every module must publish the following contract in its README and architecture catalogue before implementation is merged. The template makes ownership and dependency review explicit.

| **Contract field**           | **Required content**                                                                  |
|------------------------------|---------------------------------------------------------------------------------------|
| Module / bounded context     | Name, technical owner and business owner role                                         |
| Owned data                   | Schema, tables, primary aggregate roots, immutable records and retention class        |
| Public application interface | Exported commands/queries/facades only; request and response DTOs                     |
| Domain invariants            | Rules enforced by aggregate methods, DB constraints and transition policy             |
| Authorization                | Required role, tenant scope, ABAC attributes, RLS context and field disclosure policy |
| Transactions                 | Atomic write boundary, lock order, isolation/timeout and retry strategy               |
| Events produced              | Event name, schema version, transaction/outbox point and payload schema               |
| Events consumed              | Queue, handler, idempotency key, aggregate-version guard and DLQ owner                |
| Provider ports               | Interface, timeout, retry/breaker, idempotency, secret owner and sandbox contract     |
| Failure modes                | Conflict, unavailable dependency, unknown outcome, compensation/reconciliation        |
| Observability                | Metrics, traces, audit events, alerts and runbook                                     |
| Tests                        | Unit/integration/contract/security/concurrency/E2E and quality gate                   |
| Migration / rollback         | Expand/backfill/contract plan, compatibility and restore implications                 |

A module contract is complete only when its tables are owned by one module, every externally visible mutation has a use case and authorization policy, all produced events are versioned, and critical state transitions have tests.

# 8. Database low-level design

## 8.1 Database topology

- Amazon RDS PostgreSQL Multi-AZ writer for authoritative OLTP.
- RDS Proxy for connection pooling.
- One asynchronous read replica for eligible catalogue/list/reporting reads after consistency checks.
- All database connections use TLS; storage encrypted with KMS; database remains private.
- Payment, checkout, stock reservation, authorization-sensitive reads, order writes and journal posting use the writer.
- Read-after-write requests use the writer until replica watermark is sufficient.

## 8.2 Schema ownership

Use one PostgreSQL database with separate schemas per bounded context. Each table has exactly one owner. Cross-module references use immutable IDs and owner APIs/events. Foreign keys are enforced within a module boundary; cross-schema FK requires documented exception.

| **Schema**      | **Core tables**                                                                                                   |
|-----------------|-------------------------------------------------------------------------------------------------------------------|
| `identity`      | `user_profile`, `role_grant`, `session_audit`, `admin_identity`                                                   |
| `buyer`         | `buyer_profile`, `buyer_address`, `buyer_business_profile`                                                        |
| `seller`        | `seller_profile`, `seller_status_history`, `seller_offer_membership`                                              |
| `compliance`    | `verification_case`, `verification_document`, `compliance_rule_version`, `compliance_decision`                    |
| `catalogue`     | `platform_product`, `sku`, `category`, `supplier_offer`, `product_media`                                          |
| `pricing`       | `price_version`, `tax_rule_version`, `quote_calculation_snapshot`                                                 |
| `inventory`     | `inventory_position`, `inventory_reservation`, `inventory_movement`                                               |
| `checkout`      | `cart`, `cart_item`, `checkout_quote`, `quote_line`                                                               |
| `orders`        | `buyer_order`, `order_item`, `order_state_history`                                                                |
| `procurement`   | `supplier_purchase_order`, `procurement_line`, `supplier_acknowledgement`                                         |
| `payments`      | `payment_intent`, `payment_attempt`, `payment_webhook_inbox`, `payment_state_history`, `refund_case`              |
| `finance`       | `ledger_account`, `ledger_journal`, `ledger_entry`, `ledger_period`, `reconciliation_run`, `reconciliation_break` |
| `payouts`       | `supplier_payable`, `payable_rule_version`, `supplier_beneficiary`, `supplier_payout`, `payout_state_history`     |
| `logistics`     | `shipment`, `tracking_event`, `obd_record`, `delivery_evidence_ref`                                               |
| `cases`         | `complaint_case`, `case_evidence`, `exchange_order`, `case_decision`                                              |
| `calls`         | `call_request`, `call_session`, `call_participant`, `call_event`                                                  |
| `notifications` | `notification_intent`, `notification_delivery_attempt`, `template_version`, `user_preference`                     |
| `audit`         | `audit_event`, `audit_manifest`, `security_event`                                                                 |
| `platform`      | `outbox_event`, `idempotency_record`, `operation_job`, `feature_flag`                                             |
| `analytics`     | `metric_definition`, `metric_read_model`, `dashboard_snapshot`                                                    |
| `search`        | `search_projection`, `search_sync_job`, `search_query_log`, `vocabulary_concept`, `vocabulary_term`               |

## 8.3 Global database conventions

| **Concern**   | **Standard**                                                                                     |
|---------------|--------------------------------------------------------------------------------------------------|
| Internal IDs  | UUIDv7 generated by trusted application library                                                  |
| External IDs  | Separate provider-specific columns; never reuse internal IDs                                     |
| Time          | `TIMESTAMPTZ`, UTC                                                                               |
| Money         | `BIGINT amount_minor` + `CHAR(3) currency_code`; no float                                        |
| Quantity      | `NUMERIC(p,s)` only when fractional units are legitimately supported; otherwise integer          |
| Version       | `BIGINT version` on mutable aggregates                                                           |
| Status        | Explicit constrained status code and append-only state history                                   |
| JSONB         | For versioned snapshots/config/event payload only; not a substitute for relational query columns |
| Soft delete   | Only for genuinely reversible non-financial records; preserve audit/history                      |
| Delete        | No cascade deletion for payment, financial, audit or legal evidence records                      |
| Serialization | Explicit response DTOs; no entity serialization                                                  |

INR 15,00,000 = `150000000` paise. Store order cap and currency policy as effective-dated/versioned configuration. Monetary/tax inputs used for an order are frozen in immutable snapshots.

## 8.4 Core entity data dictionary

| **Entity**                            | **Required fields and rules**                                                                                                                               |
|---------------------------------------|-------------------------------------------------------------------------------------------------------------------------------------------------------------|
| `identity.user_profile`               | `user_id`, unique `cognito_sub`, protected phone/email values and keyed lookup hashes, verification timestamps, status, `version`, timestamps               |
| `identity.role_grant`                 | `role_grant_id`, `user_id`, `role_code`, `scope_type`, `scope_id`, status, actor, granted/revoked/expiry times; unique active grant per identity/role/scope |
| `identity.session_audit`              | session reference, user reference, event type, role version, device/risk references, timestamp; never raw token                                             |
| `buyer.buyer_profile`                 | `buyer_id`, unique `user_id` at launch, display/contact name, profile status, business-profile completion, version                                          |
| `buyer.buyer_business_profile`        | buyer ref, business/trade name, business type, billing fields, conditional compliance refs, rule versions                                                   |
| `buyer.buyer_address`                 | buyer ref, encrypted address payload/key version, default flag, status, version; at most one active default                                                 |
| `seller.seller_profile`               | `seller_id`, unique `user_id` at launch, legal name protected, display name, entity type, lifecycle/verification state, version                             |
| `seller.seller_status_history`        | seller ref, prior/new status, actor, reason, timestamp                                                                                                      |
| `compliance.verification_case`        | subject type/ID, case state, rule version, submitted snapshot, assigned reviewer, decision/reason/SLA                                                       |
| `compliance.verification_document`    | case ref, document type, private object ref, scan state, checksum, MIME/size, expiry, verification state                                                    |
| `catalogue.platform_product`          | product identity, display content, moderation/publication state, version                                                                                    |
| `catalogue.sku`                       | product ref, SKU code, unit/pack definition, sellable status                                                                                                |
| `catalogue.supplier_offer`            | seller ID, SKU ID, purchase cost snapshot/private, MOQ, lead time, offer state, version; Seller RLS                                                         |
| `pricing.price_version`               | SKU/offer scope, selling price, effective interval, approver and immutable version                                                                          |
| `pricing.tax_rule_version`            | tax category, configuration reference, jurisdiction inputs, effective interval, approval evidence; no guessed statutory value                               |
| `inventory.inventory_position`        | offer/location/custodian, on-hand/reserved/safety quantities, version; unique offer/location/custodian; quantity checks                                     |
| `inventory.inventory_movement`        | position, movement type, signed delta, source, actor, reason, idempotency and timestamp; append-only                                                        |
| `inventory.inventory_reservation`     | quote/order, position/offer, quantity, state, expiry, idempotency; unique quote+offer where required                                                        |
| `checkout.cart`                       | buyer ref, cart version, status, timestamps                                                                                                                 |
| `checkout.cart_item`                  | cart/SKU/offer refs, quantity, requested pack, version                                                                                                      |
| `checkout.checkout_quote`             | buyer, cart version, address ref, expiry, amounts, currency, price/tax/rule snapshots, serviceability and reservation refs                                  |
| `checkout.quote_line`                 | quote, SKU/offer/seller refs, quantity, sale price, tax, discount, freight/fee allocation, totals, supplier-cost snapshot reference                         |
| `orders.buyer_order`                  | order ID/number, buyer, quote unique, state, final total/currency, address snapshot ref, version, timestamps                                                |
| `orders.order_item`                   | order, seller/SKU/product refs, qty/UOM, immutable price/tax/description snapshots                                                                          |
| `orders.order_state_history`          | order, from/to state, event/cause, actor, version, timestamp                                                                                                |
| `procurement.supplier_purchase_order` | order ref, seller, fulfilment origin, PO number, status, agreed amount/currency, version                                                                    |
| `procurement.procurement_line`        | PO, order item ref, quantity, supplier cost snapshot, accepted/packed/dispatched quantities                                                                 |
| `payments.payment_intent`             | order unique active intent, provider, provider order ID, immutable amount/currency, status, idempotency reference, version                                  |
| `payments.payment_attempt`            | intent, unique provider payment ID, method, provider status, captured flag/time and verification evidence ref                                               |
| `payments.payment_webhook_inbox`      | provider, provider event ID, payload hash, signature result, raw payload restricted ref, processing state, received time; unique provider+event ID          |
| `payments.payment_state_history`      | intent, prior/new state, evidence ref, actor/system source, timestamp                                                                                       |
| `finance.ledger_journal`              | journal number, unique source event/template version, posting date, period, status, reversal-of ref                                                         |
| `finance.ledger_entry`                | journal, ledger account, debit_minor, credit_minor, currency and dimensions; exactly one positive side                                                      |
| `payouts.supplier_payable`            | Seller/PO/line refs, rule version, qualifying OBD event, gross/deduction/net snapshots, hold/status                                                         |
| `payouts.supplier_beneficiary`        | Seller, immutable beneficiary version, encrypted/tokenized bank detail ref, IFSC, holder, verification state, active flag                                   |
| `payouts.supplier_payout`             | proposal, payable refs, beneficiary version, amount, maker, checker, idempotency, provider payout ID/status                                                 |
| `logistics.shipment`                  | order/PO refs, carrier, AWB, status, version, shipment-scoped label ref                                                                                     |
| `logistics.tracking_event`            | shipment, provider event ID/sequence, event time, status, signature and payload hash; partitioned                                                           |
| `logistics.obd_record`                | shipment, OBD state, OTP verification reference, carrier agent ref, outcome and accepted timestamp                                                          |
| `logistics.delivery_evidence_ref`     | OBD/case ref, private object ID, type, checksum, purpose, retention metadata                                                                                |
| `cases.complaint_case`                | order/item scope, reason, text, status, assigned owner, SLA, decision and cost owner                                                                        |
| `calls.call_request`                  | order, buyer, seller, reason, status, scheduled slot, assigned Admin                                                                                        |
| `calls.call_session`                  | request, provider, channel ref, active window, Admin-first state and session outcome                                                                        |
| `platform.outbox_event`               | event identity/type/schema, aggregate ID/version, payload, publish lease/status/attempts                                                                    |
| `platform.idempotency_record`         | principal, operation, scope, key, request hash, processing state, response/resource ref, expiry                                                             |
| `audit.audit_event`                   | actor, action, target, reason, timestamp, previous hash, event hash, correlation ID; append-only                                                            |

## 8.5 Representative SQL constraints

    -- Money: integer paise, INR at launch
    amount_minor BIGINT NOT NULL CHECK (amount_minor >= 0),
    currency_code CHAR(3) NOT NULL CHECK (currency_code = 'INR');

    -- Inventory invariant
    CHECK (on_hand_quantity >= 0),
    CHECK (reserved_quantity >= 0),
    CHECK (safety_stock >= 0),
    CHECK (reserved_quantity <= on_hand_quantity);

    -- Ledger side rule
    CHECK (
      (debit_minor > 0 AND credit_minor = 0)
      OR
      (credit_minor > 0 AND debit_minor = 0)
    );

A journal cannot be reliably constrained balanced by a simple row-level CHECK. Posting must run through a dedicated transactional posting use case that locks the journal, sums debits/credits by currency, validates all entries and transitions it to POSTED. Restrict DB permissions and add defensive trigger protections against UPDATE/DELETE of posted entries.

## 8.6 Seller RLS

Every Seller-owned table contains `seller_id` directly where practical. Resolve Seller scope from a verified role grant in the backend, begin a database transaction, set transaction-local context, then perform tenant-owned queries.

    ALTER TABLE catalogue.supplier_offer ENABLE ROW LEVEL SECURITY;
    ALTER TABLE catalogue.supplier_offer FORCE ROW LEVEL SECURITY;

    CREATE POLICY seller_offer_isolation
    ON catalogue.supplier_offer
    FOR ALL
    USING (
      seller_id = NULLIF(current_setting('app.seller_id', true), '')::uuid
    )
    WITH CHECK (
      seller_id = NULLIF(current_setting('app.seller_id', true), '')::uuid
    );
    await queryRunner.query(
      'SELECT set_config($1, $2, true)',
      ['app.seller_id', authorizedSellerId],
    );

Rules: - App DB role is not superuser, table owner or `BYPASSRLS`. - Migration role is separate and tightly restricted. - No tenant context means no row access. - The value comes from the trusted server-side authorization context, never request body/query. - Transaction-local settings prevent pooled connection context leakage. - Background workers use explicit per-tenant iteration or narrowly privileged audited worker identity. - RLS tests cover missing context, wrong tenant, pooled-connection reuse, exports, caches and cursor reuse.

## 8.7 Transactions, locking and optimistic concurrency

- Use `SELECT ... FOR UPDATE` for stock positions in deterministic sorted ID order.
- Use conditional updates (`available >= requested`) as a second concurrency guard.
- Use `version` for optimistic concurrency on mutable profile/product/PO/config resources.
- Use `If-Match`/version on high-risk Admin changes.
- Deadlock/serialization failures: retry at most three times with jitter, then return a controlled conflict/retryable response.
- Normal DB command lock timeout: 2 seconds; explicitly approved long transactions: 5 seconds.
- OLTP read timeout: 2 seconds; OLTP write timeout: 5 seconds; report query timeout: 30 seconds. Admin exports run asynchronously.
- Never call a network provider while a transaction is open.

## 8.8 Inventory transaction

For a multi-Seller cart, reserve all required offer/location positions atomically:

1.  Load all position IDs and lock them in sorted order.
2.  Validate Seller/offer/product state, MOQ, safety stock and quantity.
3.  Increment `reserved_quantity` conditionally and append reservation/movement records.
4.  If any line fails, roll back the entire transaction.
5.  Reservation expiry is initially 900 seconds.
6.  If payment is unknown, place reservation on `UNKNOWN_PAYMENT_HOLD` for configured reconciliation window (initially 1800 seconds); do not free inventory based on client timeout.
7.  Late capture after release enters exception handling; attempt a new reservation, otherwise create a refund case. Never silently confirm fulfilment.

## 8.9 Idempotency storage

Use a unique constraint over principal + operation + resource/tenant scope + key. Persist canonical request hash, processing state and response/resource reference. Same key/same hash replays; same key/different hash returns HTTP 409. A request that may have reached an external payment/payout provider is `UNKNOWN` until reconciled. Do not create a new financial side effect under a fresh key merely because the HTTP response was lost.

## 8.10 Partitioning and retention

Monthly partition high-volume append-only tables: outbox, payment webhook inbox, tracking events, audit events, notification delivery attempts, search query logs and provider callbacks/events. Create three future months ahead and alert on missing partitions. Because PostgreSQL partitioned uniqueness generally needs partition key in the constraint, preserve global provider-event dedupe with an unpartitioned registry or a partition design that maintains provider+event uniqueness. Retention profiles are purpose/legal-hold aware; never blindly cascade-delete financial or audit data.

## 8.11 Read replica policy

Use only for eligible product/catalogue/list/reporting paths. Writer-only: checkout, payment, inventory, authorization, order mutation, journal posting and reconciliation-critical lookups. Read-your-writes uses writer or a replica watermark barrier.

## 8.12 RLS policy for API, Admin and worker execution

Existing Seller RLS DDL in §8.6 is retained. The runtime policy is expanded as follows: application API and workers MUST NOT use a database role with BYPASSRLS. Admin does not obtain blanket RLS bypass. An Admin request resolving a Seller resource must establish the specific verified seller_id scope and pass the Admin RBAC/ABAC check; cross-Seller dashboards use pre-aggregated read models that exclude Restricted rows, not a raw table bypass. Workers process Seller-owned records per tenant using the same transaction-local seller context, including jobId and worker principal audit metadata. Platform-wide worker access is limited to non-tenant outbox/inbox/queue tables or narrowly scoped reviewed stored procedures; any SECURITY DEFINER function must have fixed search_path, no dynamic SQL and an owner-only execute grant.

    -- App runtime role is intentionally not owner/superuser/BYPASSRLS.
    ALTER TABLE catalogue.supplier_offer ENABLE ROW LEVEL SECURITY;
    ALTER TABLE catalogue.supplier_offer FORCE ROW LEVEL SECURITY;

    CREATE POLICY seller_offer_isolation
    ON catalogue.supplier_offer
    FOR ALL
    USING (
      seller_id = NULLIF(current_setting('app.seller_id', true), '')::uuid
    )
    WITH CHECK (
      seller_id = NULLIF(current_setting('app.seller_id', true), '')::uuid
    );

    -- Set only after server-side role-grant resolution, inside this transaction.
    SELECT set_config('app.seller_id', :authorized_seller_id, true);
    SELECT set_config('app.actor_ref', :actor_ref, true);
    SELECT set_config('app.job_id', :job_id_or_empty, true);

Mandatory CI test: create Seller A and Seller B; set app role to non-owner/non-BYPASSRLS; verify A can read/update only A, B can read/update only B, missing context returns zero rows and insert is rejected, supplied body sellerId cannot switch scope, Admin without seller-specific permission sees no raw Seller-owned rows, authorized Admin/worker scope reads only the resolved Seller, transaction completion/rollback and pooled connection reuse clear context, and cache/cursor/export identifiers cannot replay another tenant. This test is a release-blocking security gate. A migration must inspect pg_roles and relforcerowsecurity to ensure runtime roles remain constrained.

## 8.13 Consent, OTP and privacy data storage

Identity stores challenge metadata only: challengeId, phone lookup HMAC, purpose, device registration reference, challenge-token hash, attempt count, resendAt, expiresAt, consumedAt, provider delivery reference and state. OTP plaintext is never stored. Consent evidence is stored as append-only consent events with the entity contract in §3.10. Challenge rows expire and are purged after their short security retention; consent history follows the approved privacy schedule in §13.11.

## 8.14 Cap and quote consistency

The order cap is checked on the final payable snapshot under a versioned \`ORDER_CAP\` configuration. Quote creation computes a deterministic final payable including applicable taxes, delivery and fees after discounts; order conversion verifies the same quote version, expiry, amount and cap configuration. A configuration change does not silently alter an existing unexpired quote: the quote retains the capRuleVersion and expires after its defined TTL. A cap configuration update uses an Admin If-Match version, effectiveAt timestamp, reason and audit event. Parallel order conversion uses a unique quote conversion constraint and row lock; one quote creates at most one order.

# 9. API design and contract standards

## 9.1 Canonical conventions

| **Concern**             | **Contract**                                                                       |
|-------------------------|------------------------------------------------------------------------------------|
| Root                    | `https://api.<domain>/api/v1`                                                      |
| Payload                 | REST JSON, camelCase                                                               |
| IDs                     | UUIDv7 internal; provider IDs separate                                             |
| Money                   | `{ "amountMinor": 12345, "currencyCode": "INR" }`                                  |
| Time                    | ISO-8601 UTC                                                                       |
| Trace headers           | `X-Request-Id`, `X-Correlation-Id`, W3C `traceparent`                              |
| Mutating commands       | `Idempotency-Key` required                                                         |
| Concurrency             | `If-Match` or `version` on mutable/high-risk resources                             |
| Pagination              | Opaque HMAC-signed cursor bound to actor/tenant/filter/sort                        |
| Buyer/Seller page sizes | Default 25, maximum 100                                                            |
| Admin page sizes        | Default 50, maximum 200                                                            |
| Errors                  | RFC 7807 `application/problem+json` with stable `code`, `errorClass`, safe `detail`, `retryable`, `fieldErrors`, `requestId`, `correlationId` and `traceId` |
| Versioning              | Additive changes in v1; breaking change creates v2                                 |
| Upload                  | S3 presigned session; scan before use                                              |
| Webhook                 | Exact raw body, signature check, unique event ID, durable inbox                    |

## 9.2 Standard response envelope

    {
      "data": {},
      "meta": {
        "requestId": "019...",
        "serverTime": "2026-12-20T10:15:30Z"
      }
    }

Success responses use the envelope above. Error responses use the RFC 7807 envelope in §9.8. The earlier custom `{ error, meta }` error object is withdrawn.

## 9.3 Representative public routes

**Identity/profile:** - `POST /auth/register` - `POST /auth/otp/request` - `POST /auth/otp/verify` - `POST /auth/refresh` - `POST /auth/logout` - `POST /session/active-role` - `GET /me`, `GET /app-config` - `GET/PATCH /buyers/me` - `GET/POST /buyers/me/addresses` - `PATCH/DELETE /buyers/me/addresses/{addressId}` - `GET/PATCH /sellers/me` - `POST /sellers/me/onboarding/submit` - `GET /sellers/me/onboarding` - `POST /sellers/me/bank-change-requests`

`GET /buyers/me` and `GET /sellers/me` are safe read operations. They return the existing profile or `404 PROFILE.NOT_PROVISIONED`. They must not insert profile rows or Seller status-history rows. Profile creation occurs only in the authorized role-grant provisioning transaction.

**Catalogue/search/inventory:** - `GET /catalogue/categories` - `GET /catalogue/products` - `GET /catalogue/products/{productId}` - `GET /search/products`, `GET /search/suggest` - `GET/POST /sellers/me/products` - `PATCH /sellers/me/products/{productId}` - `POST /sellers/me/products/{productId}/submit` - `POST /sellers/me/offers/{offerId}/stock-adjustments`

**Cart/checkout/orders/payment:** - `GET /cart` - `PUT /cart/items/{skuId}`, `DELETE /cart/items/{skuId}` - `POST /checkout/quotes`, `GET /checkout/quotes/{quoteId}` - `POST /orders`, `GET /orders`, `GET /orders/{orderId}` - `POST /orders/{orderId}/payment-intents` - `POST /payments/razorpay/verify`, `GET /payments/{paymentId}`

**Procurement/fulfilment:** - `GET /sellers/me/purchase-orders` - `GET /sellers/me/purchase-orders/{poId}` - `POST /sellers/me/purchase-orders/{poId}/accept` - `POST /sellers/me/purchase-orders/{poId}/reject` - `POST /sellers/me/purchase-orders/{poId}/packed` - `POST /sellers/me/purchase-orders/{poId}/dispatch-ready` - `GET /orders/{orderId}/shipments` - `GET /shipments/{shipmentId}/tracking`

**Calls/cases/admin:** - `POST /orders/{orderId}/call-requests` - `GET /call-requests/{requestId}` - `POST /admin/call-requests/{requestId}/proposals` - `POST /call-requests/{requestId}/confirm` - `POST /call-sessions/{sessionId}/join-token` - `POST /orders/{orderId}/complaints` - `POST /admin/cases/{caseId}/decisions` - `POST /admin/refunds`, `POST /admin/refunds/{refundId}/approve` - `POST /admin/payouts`, `POST /admin/payouts/{payoutId}/approve`

**Uploads/webhooks:** - `POST /uploads`, `POST /uploads/{uploadId}/complete`, `GET /uploads/{uploadId}` - `POST /webhooks/razorpay/payments` - `POST /webhooks/razorpayx/payouts` - `POST /webhooks/carriers/{providerCode}` - `POST /webhooks/agora`

The full route catalogue and access policy must be maintained as OpenAPI 3.x in source control and validated in CI. The list above is a summary of canonical path names; it does not replace the complete OpenAPI artifact. Do not publish aliases such as `/payment-attempts`, `/seller/pos`, `/webhooks/razorpay`, `/webhooks/delivery/{provider}` or `/webhooks/av/{provider}`.

## 9.4 Checkout quote request/response

Request:

    {
      "cartVersion": 12,
      "addressId": "019...",
      "requestedDeliveryMode": "STANDARD"
    }

Response values are server-calculated, not client-authoritative:

    {
      "data": {
        "quoteId": "019...",
        "currencyCode": "INR",
        "items": [
          {
            "skuId": "019...",
            "sellerId": "019...",
            "quantity": 20,
            "unitPriceMinor": 12500,
            "lineTotalMinor": 250000
          }
        ],
        "subtotalMinor": 250000,
        "discountMinor": 0,
        "taxMinor": 45000,
        "deliveryMinor": 5000,
        "totalMinor": 300000,
        "expiresAt": "2026-12-20T10:30:00Z",
        "capRuleVersion": "ORDER-CAP-1"
      }
    }

## 9.5 Create order rules

`POST /orders` accepts quote ID and terms version only. It does not accept a client total, price, tax, supplier cost or order state. Backend verifies Buyer ownership, quote expiry, quote conversion uniqueness, reserved inventory, serviceability and final cap. One quote may convert once.

## 9.6 Payment intent rules

One internal PaymentIntent per Buyer order is active at a time. Amount/currency is loaded from immutable order/quote snapshot. On timeout during Razorpay order creation, set `PROVIDER_ORDER_UNKNOWN`; do not immediately create a second provider order. Reconcile using stored receipt/metadata and provider fetch/report facilities.

## 9.7 Rate limits

Initial HLD baseline:

| **Endpoint class**    | **Guest**                  | **Buyer/Seller**         | **Admin**           | **Enforcement**                           |
|-----------------------|----------------------------|--------------------------|---------------------|-------------------------------------------|
| OTP request           | 3/15 min per phone, 10/day | Same                     | N/A                 | WAF + auth service + device/IP velocity   |
| Public catalogue      | 60/min/IP                  | 120/min/user             | 300/min             | Gateway + Redis                           |
| Search                | 30/min/IP                  | 60/min/user              | 120/min             | Gateway + Search                          |
| Authenticated read    | N/A                        | 120/min/user             | 240/min/admin       | Gateway + module                          |
| Authenticated write   | N/A                        | 30/min/user              | 60/min/admin        | Gateway + domain                          |
| Checkout quote        | N/A                        | 10/min/user              | N/A                 | Gateway + Checkout                        |
| Payment intent        | N/A                        | 5/min/order, 10/min/user | Finance read-only   | Payment module; abuse counter fail-closed |
| Admin financial write | N/A                        | N/A                      | 10/min/admin        | Gateway + maker/checker                   |
| Export                | N/A                        | N/A                      | 2 active jobs/admin | Export quota                              |
| Upload session        | N/A                        | 10/hour/user             | 30/hour/admin       | Upload module                             |
| AV token issue        | N/A                        | 5/min/session            | 10/min/admin        | Call module                               |

These are starting controls to validate in load/fraud testing, not immutable platform capacity guarantees. Financial writes fail closed if required abuse/rate state is unavailable; provider webhooks use DB uniqueness rather than Redis-only dedupe.

## 9.8 Error envelope and HTTP status mapping

Use RFC 7807-compatible \`application/problem+json\` with stable platform extensions. The request ID, correlation ID and trace ID are generated or validated at the edge and propagated through API, outbox event, SQS message, provider adapter and audit record. Do not reflect an untrusted trace header into authorization. The client receives safe messages only; internal provider body/stack traces are never returned.

    {
      "type": "https://api.example.invalid/problems/inventory-insufficient-stock",
      "title": "Insufficient stock",
      "status": 409,
      "detail": "One or more items are no longer available in the requested quantity.",
      "instance": "/api/v1/checkout/quotes",
      "code": "INVENTORY.INSUFFICIENT_STOCK",
      "errorClass": "BUSINESS_RULE",
      "retryable": false,
      "fieldErrors": [],
      "requestId": "019...",
      "correlationId": "019...",
      "traceId": "00-..."
    }

| **HTTP**        | **Error code family/examples**                                                    | **Retry behaviour**                                                        |
|-----------------|-----------------------------------------------------------------------------------|----------------------------------------------------------------------------|
| 400             | API.VALIDATION_ERROR, AUTH.CHALLENGE_INVALID, WEBHOOK.PAYLOAD_INVALID             | No; fix request                                                            |
| 401             | AUTH.TOKEN_INVALID, AUTH.SESSION_REVOKED, AUTH.DEVICE_MISMATCH                    | Re-authenticate; do not retry same invalid token                           |
| 403             | AUTH.ROLE_NOT_GRANTED, ACCESS.RESOURCE_FORBIDDEN, REFUND.APPROVAL_REQUIRED        | No; permission or independent approval required                            |
| 404             | RESOURCE.NOT_FOUND                                                                | No; resource absent or intentionally concealed                             |
| 409             | API.IDEMPOTENCY_KEY_REUSED, INVENTORY.INSUFFICIENT_STOCK, ORDER.ALREADY_CONFIRMED | Only after refreshing state; same idempotency key semantics apply          |
| 410             | AUTH.CHALLENGE_EXPIRED, RESOURCE.GONE                                             | Restart only the safe workflow                                             |
| 412             | PROFILE.VERSION_CONFLICT, RESOURCE.VERSION_CONFLICT                               | Read latest and resolve conflict                                           |
| 413 / 415       | UPLOAD.SIZE_EXCEEDED / UPLOAD.MEDIA_TYPE_UNSUPPORTED                              | No; change file/request                                                    |
| 422             | CHECKOUT.ORDER_CAP_EXCEEDED, REFUND.EXCEEDS_REMAINING, TAX.CONFIGURATION_MISSING  | No; business/configuration correction                                      |
| 426             | APP.UPGRADE_REQUIRED                                                              | Upgrade to minimum supported version                                       |
| 429             | RATE_LIMIT.EXCEEDED, AUTH.OTP_RATE_LIMITED                                        | Retry no earlier than Retry-After                                          |
| 500             | SYSTEM.INTERNAL                                                                   | Do not blindly retry financial mutations; contact/reconcile by resource ID |
| 502 / 503 / 504 | PROVIDER.UNAVAILABLE, SEARCH.UNAVAILABLE, DEPENDENCY.TIMEOUT                      | Retry only when retryable=true; financial UNKNOWN requires reconciliation  |

Every error includes \`Retry-After\` when rate-limited or intentionally delayed, and \`X-Request-Id\`, \`X-Correlation-Id\`. API Gateway creates/propagates request ID; backend returns canonical request/correlation ID. The same correlation ID is included in outbox metadata and SQS message attributes. Error body must not disclose whether an account exists, internal IDs beyond the caller's scope, SQL text, provider secrets or full PII.

## 9.9 Idempotency contract — all mutating endpoints

Header: \`Idempotency-Key\` is mandatory for every public POST/PUT/PATCH/DELETE that creates or changes business state, including OTP request/verify, registration, profile/address, cart writes, quote/order, payment, inventory, PO acknowledgement, dispatch-ready, upload completion, call/case/refund, payout/bank change, consent/deletion and Admin configuration/decision commands. Read-only GET/HEAD are exempt. Provider webhooks are deduplicated by provider event ID in their durable inbox and do not trust a client key.

| **Rule**                  | **Contract**                                                                                                                                                                                         |
|---------------------------|------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------|
| Format                    | UUIDv4 or UUIDv7 canonical string; reject malformed keys or keys \> 64 characters                                                                                                                    |
| Scope                     | Authenticated principal (or pre-auth challenge principal) + operation code + tenant/resource scope; server constructs scope                                                                          |
| Payload binding           | Store canonical JSON request hash after normalization; exclude volatile trace headers; include path/query command identity                                                                           |
| Same key + same hash      | Replay the original safe HTTP status/body/resource reference; do not rerun side effects                                                                                                              |
| Same key + different hash | 409 API.IDEMPOTENCY_KEY_REUSED; no side effect                                                                                                                                                       |
| Concurrent duplicate      | Unique insert/lease serializes owner; other request receives 202 + operation/resource status or waits boundedly                                                                                      |
| Unknown provider outcome  | Persist UNKNOWN; reconcile by original provider reference/receipt before any retry; never issue a new key to force duplicate charge/payout                                                           |
| Retention                 | \[ASSUMPTION — requires confirmation\] Keep full idempotency response/record for 7 days; resource/provider uniqueness and financial event dedupe remain permanent for the applicable record lifetime |
| Replay security           | Re-authorize current principal and resource before returning sensitive response; do not replay bearer tokens, OTP or secrets                                                                         |

This contract applies at the controller/interceptor boundary and is repeated in module command handlers as a defense-in-depth invariant. DB uniqueness is authoritative; Redis may accelerate but cannot be the only dedupe store. See §§8.9 and 11.11.

## 9.10 Rate-limit and app-version response policy

| **Endpoint / class**         | **Limit**                                   | **Window**               | **Scope key**                          | **Response**                                           |
|------------------------------|---------------------------------------------|--------------------------|----------------------------------------|--------------------------------------------------------|
| OTP request                  | 3                                           | 15 minutes; 10/day       | phone HMAC + IP + device               | 429 + Retry-After; generic non-enumerating body        |
| OTP verify                   | 5 attempts/challenge; 10/minute             | challenge TTL / minute   | challenge + phone HMAC + IP + device   | 429 + Retry-After; lock challenge                      |
| Guest catalogue              | 60                                          | 1 minute                 | IP                                     | 429 + Retry-After                                      |
| Buyer/Seller catalogue reads | 120                                         | 1 minute                 | user + device                          | 429 + Retry-After                                      |
| Search                       | 30 guest / 60 authenticated                 | 1 minute                 | IP or user + device                    | 429 + Retry-After                                      |
| Search autocomplete          | 30 guest / 60 authenticated                 | 1 minute                 | IP or user + device                    | 429 + Retry-After                                      |
| Authenticated writes         | 30 Buyer/Seller; 60 Admin                   | 1 minute                 | user + tenant + route class            | 429 + Retry-After                                      |
| Checkout quote               | 10                                          | 1 minute                 | Buyer user + active Buyer tenant       | 429 + Retry-After                                      |
| Payment intent               | 5/order; 10/user                            | 1 minute                 | order + user                           | 429 + Retry-After; fail closed on abuse-counter outage |
| Payment status               | 60 Buyer; 120 Admin                         | 1 minute                 | user + role                            | 429 + Retry-After                                      |
| Admin financial writes       | 10                                          | 1 minute                 | Admin user + permission                | 429 + Retry-After; maker/checker remains required      |
| Upload sessions              | 10 Buyer/Seller per hour; 30 Admin per hour | 1 hour                   | user + device                          | 429 + Retry-After                                      |
| AV join-token issuance       | 5 participant; 10 Admin                     | 1 minute                 | session + participant                  | 429 + Retry-After                                      |
| Consent/deletion/recovery    | 5                                           | 15 minutes               | user/phone + IP + device               | 429 + Retry-After; generic response                    |
| Provider webhooks            | Provider contract + bounded body rate       | Provider-specific window | provider signature + provider event ID | Signature + DB dedupe; not Redis-only                  |

The table preserves HLD rate limits and adds device/tenant scopes. \[ASSUMPTION — requires confirmation\] OTP verify limit and privacy/recovery caps are conservative launch values pending fraud testing. Rate-limit responses include \`Retry-After\`, \`X-RateLimit-Limit\`, \`X-RateLimit-Remaining\`, \`X-RateLimit-Reset\`.

## 9.11 Privacy and account lifecycle API additions

The endpoints in §3.9 are added to OpenAPI 3.x. Each mutating endpoint requires Idempotency-Key, authentication/authorization as stated, a request schema, response schema, audit classification, rate-limit policy and documented safe errors. The OpenAPI artifact in source control is the executable source for server/client generation and CI compatibility checks.

# 10. Core workflow designs

## 10.1 Multi-Seller checkout to order

    Buyer App
      -> CheckoutController
      -> CreateQuoteUseCase
           -> BuyerAccessPolicy
           -> CartRepository
           -> CatalogueReadPort (authoritative product/offer state)
           -> PricingEngine + TaxRuleVersion
           -> ServiceabilityPort (delivery coverage + OBD capability)
           -> InventoryReservationService (atomic all-lines)
           -> QuoteRepository
      -> Return immutable 15-minute quote

    Buyer confirms quote
      -> CreateOrderUseCase
           -> verify quote owner/version/expiry and not converted
           -> create one BuyerOrder + immutable order item snapshots
           -> group lines by Seller/fulfilment origin
           -> create separate Seller POs through Procurement owner command in state CREATED
           -> persist seller_po.created outbox event(s); do not notify Sellers
      -> PAYMENT_PENDING

Pre-conditions: - Buyer role is active and eligible. - Seller, product and offer are active/approved. - MOQ, quantity, Buyer compliance and serviceability are valid. - Destination supports mandatory OBD. - All commercial amounts are server-calculated from versioned price/tax settings. - Final payable is positive and not above INR 15 lakh inclusive of taxes/delivery/fees after discounts. - Inventory reservation succeeds for every cart line or rolls back entirely.

## 10.2 Payment capture

    Buyer App -> POST /orders/{orderId}/payment-intents
    API -> PaymentIntentService
      -> persist internal intent + idempotency + outbox/operation reference
      -> Razorpay adapter creates Provider Order (outside DB transaction)
      -> persist provider order ID or PROVIDER_ORDER_UNKNOWN
    API -> App receives provider order ID + key ID + safe display data
    App -> Razorpay Standard Checkout
    App -> POST verify result (untrusted outcome hint)
    Backend -> verify signature from server-stored provider order ID
            -> fetch provider payment / verify webhook evidence
            -> validate account, provider order, payment ID, amount, currency, captured flag
            -> PaymentIntent state CAPTURED only on trusted evidence
            -> append state history + outbox payment.captured
    Order consumer -> idempotently confirms order and activates already-persisted Seller POs

The app callback is not proof. A valid signature alone does not replace captured-status verification. Provider timeout yields processing/unknown; no blind second charge.

## 10.3 Seller PO and supplier-direct shipment

- Seller PO records are persisted in the parent-order creation transaction, one PO per Seller group or fulfilment origin, in state `CREATED`. They remain invisible and non-actionable to Sellers until verified capture.
- After the captured event, Procurement transitions each persisted PO to `SENT_TO_SELLER` and notifies the Seller. Procurement does not create a second PO for the same Seller grouping.
- If payment fails or expires, unpaid PO records are cancelled or expired through a guarded command and never become Seller-actionable.
- Seller accepts/rejects only after `SENT_TO_SELLER`; rejection creates exception and does not silently reverse Buyer payment.
- Seller confirms packing/dispatch readiness.
- Fulfilment calls Delivery Adapter using stable command reference; persist AWB/label.
- Seller receives shipment-scoped carrier label; Buyer address-book API remains unavailable.
- Multiple shipments may exist for one Buyer order. Order completion waits for all applicable shipment/OBD outcomes or an explicitly authorized exception.

## 10.4 Mandatory Open Box Delivery

    Carrier -> authenticated/signed OBD start event
    Backend -> validate shipment and event sequence
    Backend/Carrier -> Buyer OTP workflow
    Buyer -> gives OTP to authenticated carrier agent
    Carrier -> signed event with agent ref + OTP verification ref + outcome
    Backend -> validate signature, shipment, sequence and required evidence
           -> persist OBD record + event history
           -> DELIVERED_ACCEPTED or REFUSED/DELIVERY_EXCEPTION
           -> publish obd.accepted or obd.refused

No shipment can become `DELIVERED_ACCEPTED` without mandatory OBD evidence. Photo/signature are supplementary only when allowed and necessary. If a PIN code or product cannot support OBD, checkout/dispatch is blocked. Refusal puts supplier payable on hold and creates exception/case workflow.

## 10.5 Supplier payable and payout

Payable is evaluated only after qualifying accepted OBD/delivery and approved versioned rule. The calculation snapshot must retain supplier purchase value, permitted deductions, adjustments, approved withholding and the rule/config version. Do not hardcode commission or tax deductions.

Payout flow: 1. Payable eligibility service identifies candidate payables. 2. Validate Seller active status, beneficiary verified, no bank-change hold, no complaint/chargeback hold and required invoice/contract evidence. 3. Finance Maker creates payout proposal with selected payable IDs, beneficiary version, amount and reason; backend recomputes amounts. 4. Finance Checker independently approves; same actor cannot make and approve high-risk payout. 5. Payout orchestrator sends RazorpayX request with provider idempotency and allowlisted egress. 6. `QUEUED`/`PROCESSING` is not `PAID`; provider/bank reconciliation required. 7. On submission timeout, set `SUBMISSION_UNKNOWN` and reconcile before any retry.

## 10.6 Refund and complaint

Complaint case and refund are separate records. Admin decisions specify item scope, reason, evidence refs, assigned owner, SLA, decision and cost owner. Refund refers to original captured payment. Refund amount must be \> 0 and no more than captured amount minus successful and pending refunds. A failed attempt moves to retry review and a controlled new provider attempt ID; retain every previous attempt. Tax invoice/credit note treatment uses approved tax/accounting configuration, not gateway logic.

## 10.7 Packaging inspection call

- Buyer can request only after captured payment and before dispatch.
- Admin Call Coordinator reviews and proposes a slot.
- Buyer and Seller confirm slot.
- Backend assigns Admin and creates provider session/channel.
- Admin must join first; Buyer/Seller tokens are short-lived (600 seconds) and issued only to scheduled, assigned participants.
- No recording by default.
- Admin absence, no-show, cancellation, provider failure and reconnect are explicit states.
- Provider join events do not replace platform attendance/consent records.

## 10.8 Tax calculation, invoice and GST control engine

Tax is a versioned calculation engine, not hardcoded arithmetic in checkout or Razorpay adapters. Pricing/Tax owns \`hsn_sac_mapping_version\`, \`tax_rule_version\`, \`place_of_supply_rule_version\`, \`invoice_series\`, \`invoice_document\`, \`einvoice_submission\` and \`tax_collection_config\` (exact table ownership follows the Pricing/Finance schema ADR and HLD ownership register). Each checkout quote stores immutable inputs and output snapshots: supplier/contracting entity reference, buyer registration state, ship-from and ship-to state/country, product HSN/SAC and tax category, supply date, discount allocation, freight/fees allocation, price mode (INCLUSIVE or EXCLUSIVE), rule version, component amounts in paise and rounding method.

| **Engine stage**            | **Required design behaviour**                                                                                                                                                                               | **Control / blocking condition**                                                                                                                                                                                                               |
|-----------------------------|-------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------|------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------|
| HSN/SAC resolution          | Resolve product tax classification from an approved effective-dated catalogue mapping; SKU inherits only where approved.                                                                                    | Unknown, expired or conflicting HSN/SAC -\> TAX.CLASSIFICATION_REQUIRED; block invoice and checkout where tax amount cannot be lawfully calculated.                                                                                            |
| Rate resolution             | Look up approved central/state/integrated/cess component configuration by effective date, classification and jurisdiction.                                                                                  | No statutory percentage is hardcoded in application; rate version and approver evidence are snapshotted.                                                                                                                                       |
| Place of supply             | Resolve using approved legal rule inputs and actual contracting/seller-of-record arrangement.                                                                                                               | Rule outcome stored with source version; missing/ambiguous result -\> TAX.POS_UNRESOLVED.                                                                                                                                                      |
| Inclusive/exclusive price   | Inclusive mode extracts tax using configured rule and rounding; exclusive mode adds component tax to taxable base.                                                                                          | Buyer-facing quote labels and order snapshots show inclusive/exclusive mode and itemized components as configured.                                                                                                                             |
| Discount/freight allocation | Allocate order/line discounts and shipping/fees using approved allocation strategy and retain exact per-line tax base.                                                                                      | Allocation method version is immutable for the order; ensure line sum equals order total.                                                                                                                                                      |
| Invoice numbering           | Dedicated series per approved legal entity/registration/location/document type/financial year, with serial allocation protected by a database transaction and no reuse.                                     | Number series configuration and actual invoice issuer/format require Tax Owner approval. Failed issuance numbers follow documented void/cancel policy, never silent reuse.                                                                     |
| E-invoice IRN/QR            | Adapter submits eligible invoice data to the selected IRP; persist request hash, IRN, acknowledgement number/date, signed QR reference and state.                                                           | Eligibility threshold, person/entity class, exclusions, timing and cancellation rules are versioned external configuration; no threshold is hardcoded.                                                                                         |
| GST-TCS / ECO               | Tax module has a versioned determination hook for operator role, supplier/own-account classification, consideration collection, net taxable supplies, rate/effective date and return-period reconciliation. | Whether this platform is an ECO required to collect TCS, the base/rate/exceptions and reporting obligations are \[PENDING — OWNER: Indirect Tax Counsel — DUE: DATE TBD — escalate to Finance Director\]. No TCS is calculated until approved. |
| Credit note / amendment     | Refund/exchange workflow asks tax engine for approved adjustment/credit-note requirement, original invoice reference and reason code.                                                                       | Do not assume every refund/exchange creates a credit note; rule/version and issuer must be approved.                                                                                                                                           |

\[PENDING — OWNER: Indirect Tax Counsel + Finance Controller — DUE: DATE TBD — escalate to CFO\] Confirm legal seller-of-record/principal-reseller model, GST registration map, HSN/SAC mapping, applicable rates, place-of-supply rules, inclusive/exclusive presentation, invoice series and e-invoicing eligibility/IRP integration. \[PENDING — OWNER: Indirect Tax Counsel — DUE: DATE TBD — escalate to CFO\] Determine whether Section 52 GST-TCS applies to the actual platform funds flow and define effective-dated configuration. Tax configuration is a launch blocker; no invoice or tax amount may be guessed. See gate P-02 and P-14.

Invoice numbering must use a database transaction plus uniqueness over legal entity/registration/location/document type/financial year/serial. IRP integration is an adapter; the selected IRP/GSP is \[PENDING — OWNER: Finance Systems / Procurement — DUE: DATE TBD — escalate to Finance Director\]. Do not claim e-invoice applicability from the technology design; Tax Owner determines the notified class/threshold and effective date.

## 10.9 Refund orchestration, gateway reversal and ledger treatment

Refund triggers include failed or refused delivery/OBD after an approved resolution, upheld complaint, approved exchange cancellation, duplicate/incorrect captured payment, late captured payment where fresh inventory reservation fails, and a statutory remedy when confirmed by the responsible legal/compliance owner. A complaint decision is not itself a gateway refund command; Finance Maker proposes and authorized Finance Checker approves according to configured amount thresholds. Partial and full refund are supported. Refund must link to original PaymentIntent and captured provider payment, and cannot exceed captured amount minus successful plus pending refund amounts.

| **Step**     | **Operation**                                                        | **Required evidence / guard**                                                                          |
|--------------|----------------------------------------------------------------------|--------------------------------------------------------------------------------------------------------|
| 1\. Initiate | Create RefundCase and refund amount/item allocation                  | Original payment CAPTURED; idempotency; reason code; trigger source and case reference                 |
| 2\. Review   | Resolve case/refund policy and customer communication                | Assigned reviewer; evidence; item/quantity; remaining refundable amount; duplicate request check       |
| 3\. Approve  | Finance Checker approves if threshold/separation-of-duties requires  | Maker != Checker; step-up; If-Match; tax/credit-note determination attached                            |
| 4\. Submit   | Refund adapter calls Razorpay refund API outside DB transaction      | Stable refund attempt ID; provider-supported idempotency only when verified; no blind duplicate retry  |
| 5\. Confirm  | Webhook/fetch/reconciliation determines PROCESSED / FAILED / UNKNOWN | Provider refund ID, amount, currency, original payment ID and account match                            |
| 6\. Post     | Finance ledger posts configured compensating journal                 | Unique source event; balanced by currency; immutable posted journal; approved account/template version |
| 7\. Close    | Order/case consumer updates outcome and notification                 | Do not close while provider state/ledger reconciliation is unresolved                                  |

Gateway reversal is performed only through the original payment provider against the captured payment reference; never treat a local status change as a refund. If provider submission times out, status becomes SUBMISSION_UNKNOWN/PENDING and reconciliation fetches by the original provider references before retry. Every retry is a new RefundAttempt ID linked to the same RefundCase; previous attempts remain immutable. Credit-note/invoice adjustment runs only through the approved tax engine policy, not in the gateway adapter.

Illustrative ledger direction, subject to approved chart-of-accounts/accounting policy: (a) refund processed: debit approved sales return/refund liability and applicable tax reversal accounts; credit gateway receivable/bank clearing as appropriate; (b) supplier payable reversal/claim: debit Supplier Payable or approved recovery account; credit cost/adjustment account. Exact account names, recognition date, tax split and credit-note treatment are \[PENDING — OWNER: Finance Controller + Indirect Tax Counsel — DUE: DATE TBD — escalate to CFO\]. Journals are compensating and balanced; never edit the original capture or posted journal.

# 11. State machines and concurrency controls

## 11.1 Order

Canonical parent-order path: `CREATED -> PAYMENT_PENDING -> CONFIRMED -> PROCUREMENT_IN_PROGRESS -> FULFILMENT_IN_PROGRESS -> PARTIALLY_SHIPPED -> DELIVERED_PENDING_ACCEPTANCE -> COMPLETED`.

Additional states: `PAYMENT_UNKNOWN` while capture is unreconciled; `CANCEL_REQUESTED` then `CANCELLED` for authorized pre-dispatch cancellation; `DELIVERY_EXCEPTION`; `EXCEPTION`; `REFUND_PENDING -> REFUNDED` after full refund processed/reconciled. Quote `DRAFT` / `QUOTED` remain Checkout quote states and are not parent-order states. Order does not own payment state. Parent fulfilment state is derived from child PO/shipment/OBD outcomes where stated. Multi-Seller order completion waits until shipments/OBD outcomes resolve or approved exception/partial outcome is recorded. `IN_TRANSIT` is a shipment state, not a parent-order state.

## 11.2 Payment

The canonical PaymentIntent machine is §11.9. Implementation enums must use that machine, including `CREATED`, `PROVIDER_ORDER_PENDING`, `PROVIDER_ORDER_UNKNOWN`, `PENDING`, `AUTHORIZED`, `CAPTURE_PENDING`, `CAPTURE_UNKNOWN`, `CAPTURE_FAILED`, `VOID_PENDING`, `VOID_UNKNOWN`, `VOIDED`, `FAILED`, `EXPIRED`, `CAPTURED` and the refund follow-on states. The short path `CREATED -> PROVIDER_ORDER_PENDING -> PENDING -> AUTHORIZED -> CAPTURED` is a summary only.

Alternative paths: provider create timeout -> `PROVIDER_ORDER_UNKNOWN`; provider confirms failure -> `FAILED`; expiry -> `EXPIRED`; capture -> partial/full refund lifecycle. No mobile callback-only transition. Validate provider order ID, amount, currency, account and captured flag. Terminal history is never deleted. `PROVIDER_ORDER_CREATED` is not a canonical state name; after provider-order confirmation the state is `PENDING`.

## 11.3 Shipment/OBD

Canonical shipment path: `BOOKING_PENDING -> BOOKED -> PICKUP_PENDING -> PICKED_UP -> IN_TRANSIT -> OUT_FOR_DELIVERY -> OBD_IN_PROGRESS -> DELIVERED_ACCEPTED`.

Shipment exceptions: `REFUSED`, `DELIVERY_FAILED`, `DELIVERY_EXCEPTION`, `RETURN_PENDING -> RETURNED`, `RETURN_TO_ORIGIN`, `CANCELLED`. Provider event ID, sequence and aggregate version prevent duplicate/out-of-order regression.

OBD is a separate session aggregate: `NOT_STARTED -> STARTED -> OTP_VERIFIED -> ACCEPTED`, with `REFUSED`, `EVIDENCE_REJECTED`, `EXPIRED` and `EXCEPTION`. Shipment `DELIVERED_ACCEPTED` still requires signed OBD evidence. `AWB_CREATED` is not a canonical shipment state; AWB persistence is represented by `BOOKED`.

## 11.4 Seller verification

`DRAFT -> SUBMITTED -> UNDER_REVIEW -> APPROVED | REJECTED | CORRECTION_REQUESTED`; correction loops to submitted. Approved can become `SUSPENDED`, `BLOCKED` or `REVERIFICATION_REQUIRED`. Every decision has reviewer and reason.

## 11.5 Procurement

Canonical Seller PO path: `CREATED -> SENT_TO_SELLER -> ACCEPTED | REJECTED -> PACKING -> DISPATCH_READY -> DISPATCHED -> FULFILLED_OBD -> CLOSED`, with `EXCEPTION` and `CANCELLED`.

`CREATED` is persisted with the parent order and is not Seller-visible. `SENT_TO_SELLER` occurs only after verified `payment.captured`. `PENDING_SELLER` and `READY_FOR_DISPATCH` are withdrawn aliases for `SENT_TO_SELLER` and `DISPATCH_READY`. Rejected, partial or overdue PO creates an exception; it does not silently change Buyer payment.

## 11.6 Payable and payout

Payable: `NOT_ELIGIBLE -> CALCULATED -> HELD | ELIGIBLE -> RESERVED_FOR_PAYOUT -> PARTIALLY_PAID | PAID`. Adjustments or holds may move `ELIGIBLE` back to `HELD`. Payout submission states are not payable states.

Payout: `DRAFT -> PROPOSED -> MAKER_SUBMITTED -> CHECKER_APPROVED -> SUBMISSION_PENDING -> PROVIDER_SUBMITTED | SUBMISSION_UNKNOWN -> PROCESSING -> PAID | FAILED | REVERSED | CANCELLED`. `QUEUED` / `PROCESSING` is not `PAID`.

No held or reversed payable can pay. Paid means provider/bank evidence and reconciliation satisfy the configured accounting policy, not merely API acceptance.

## 11.7 Complaint, exchange and refund

Complaint / replacement case: `OPEN -> TRIAGED -> EVIDENCE_PENDING -> SELLER_RESPONSE_PENDING -> DECISION_PENDING -> REPLACEMENT_PENDING | REFUND_PENDING -> RESOLVED -> CLOSED`, or `REJECTED`. Replacement fulfilment may continue `REVERSE_PICKUP -> REPLACEMENT_DISPATCHED`. Buyer-facing labels may say submitted/under review, but stored states use this machine.

Refund: `REQUESTED -> PROPOSED -> APPROVAL_PENDING -> APPROVED -> SUBMISSION_PENDING -> SUBMITTED | SUBMISSION_UNKNOWN -> PROCESSING -> PROCESSED | FAILED -> RETRY_REVIEW`, plus `REJECTED` and `REVERSED`. The detailed guards remain in §11.10. Failure retains prior attempt records.

## 11.8 Call session

`REQUESTED -> UNDER_REVIEW -> SLOT_PROPOSED -> SCHEDULED -> ADMIN_JOINED -> IN_PROGRESS -> COMPLETED`; terminal alternatives `CANCELLED`, `NO_SHOW`, `PROVIDER_FAILED`, `ADMIN_ABSENT`.

## 11.9 PaymentIntent authorization/capture/void lifecycle

Auto-capture remains the launch preference from HLD. The internal model still records the provider-observed authorization and capture stages, because provider callbacks, delayed capture and unknown outcomes must not be collapsed into a single “success” flag. A capture attempt is distinct from a PaymentIntent. Provider-specific manual capture/void support is enabled only after the exact account API capability is verified.

    stateDiagram-v2
      [*] --> CREATED
      CREATED --> PROVIDER_ORDER_PENDING
      PROVIDER_ORDER_PENDING --> PENDING: provider order confirmed
      PROVIDER_ORDER_PENDING --> PROVIDER_ORDER_UNKNOWN: create timeout
      PROVIDER_ORDER_UNKNOWN --> PENDING: reconciliation finds provider order
      PROVIDER_ORDER_UNKNOWN --> FAILED: proven no provider order / final failure
      PENDING --> AUTHORIZED: provider confirms authorization
      PENDING --> CAPTURE_PENDING: auto-capture accepted / capture requested
      AUTHORIZED --> CAPTURE_PENDING: capture command accepted
      AUTHORIZED --> VOID_PENDING: capture cannot proceed / order cancelled
      CAPTURE_PENDING --> CAPTURED: trusted capture evidence
      CAPTURE_PENDING --> CAPTURE_UNKNOWN: timeout / uncertain response
      CAPTURE_UNKNOWN --> CAPTURED: fetch/webhook confirms captured
      CAPTURE_UNKNOWN --> AUTHORIZED: provider confirms still authorized
      CAPTURE_UNKNOWN --> CAPTURE_FAILED: provider confirms failure
      CAPTURE_FAILED --> VOID_PENDING: authorization remains valid and void allowed
      CAPTURE_FAILED --> FAILED: authorization expired/failed
      VOID_PENDING --> VOIDED: provider confirms void
      VOID_PENDING --> VOID_UNKNOWN: void outcome unknown
      VOID_UNKNOWN --> VOIDED: reconciliation confirms void
      VOID_UNKNOWN --> AUTHORIZED: provider confirms still authorized
      PENDING --> FAILED: provider failure
      PENDING --> EXPIRED: provider expiry
      CAPTURED --> REFUND_PENDING: approved refund
      REFUND_PENDING --> PARTIALLY_REFUNDED
      REFUND_PENDING --> REFUNDED

Figure 11-1. PaymentIntent state machine — rendered view of the Mermaid source above.

<img src="media/image2.png" title="Figure 11-1 PaymentIntent lifecycle" style="width:6.15in;height:5.81518in" alt="PaymentIntent state machine showing provider-order creation, unknown provider outcome, pending, authorization, capture pending/unknown/failed, void pending/unknown/voided, captured and refund states." />

| **Transition / state**                            | **Guard**                                                                                     | **Actor / evidence**                                        |
|---------------------------------------------------|-----------------------------------------------------------------------------------------------|-------------------------------------------------------------|
| CREATED -\> PROVIDER_ORDER_PENDING                | Unique active intent for order; amount/currency immutable                                     | PaymentIntent service                                       |
| PROVIDER_ORDER_PENDING -\> PROVIDER_ORDER_UNKNOWN | Provider create timeout after request may have reached provider                               | Payment service; reconciliation required                    |
| PENDING -\> AUTHORIZED                            | Provider payment fetch/webhook confirms authorization and order/account/amount/currency match | Payment adapter normalized evidence                         |
| AUTHORIZED/PENDING -\> CAPTURE_PENDING            | Auto-capture state or approved capture attempt; stable attempt ID                             | Payment Orchestrator                                        |
| CAPTURE_PENDING -\> CAPTURE_UNKNOWN               | Timeout/transport uncertainty; no proof of failure                                            | Payment Orchestrator; retain inventory UNKNOWN_PAYMENT_HOLD |
| CAPTURE_UNKNOWN -\> CAPTURED                      | Provider fetch or signed webhook confirms captured; amount/currency/provider-order match      | Payment reconciliation worker                               |
| CAPTURE_FAILED -\> VOID_PENDING                   | Provider reports capture failed and authorization is still valid/voidable                     | Payment Orchestrator; provider contract verified            |
| VOID_PENDING -\> VOIDED                           | Provider confirms authorization void/reversal                                                 | Payment adapter + reconciliation                            |
| Any pending/authorized -\> FAILED/EXPIRED         | Provider final failure/expiry validated                                                       | Payment Orchestrator                                        |
| CAPTURED -\> REFUND_PENDING                       | RefundCase approved and refundable balance reserved                                           | Refund Manager                                              |

Capture timeout: retain the internal attempt as CAPTURE_UNKNOWN, keep inventory in UNKNOWN_PAYMENT_HOLD for the configured 1800 seconds or until authoritative reconciliation, and display PROCESSING. Reconciliation polls/fetches provider state and consumes webhooks idempotently. If authorization succeeded but capture failed, do not mark paid or create procurement; retry capture only if the provider confirms the first attempt did not capture and its API supports a safe retry under the same logical intent. Otherwise void the remaining authorization when supported, release inventory only after final non-capture/void evidence and let the Buyer start a controlled new attempt. A late capture after stock release requires a fresh reservation; if unavailable, create a refund exception. The HLD auto-capture policy remains the default.

## 11.10 Refund state machine and transition guards

    stateDiagram-v2
      [*] --> REQUESTED
      REQUESTED --> PROPOSED: valid case/payment reference
      PROPOSED --> APPROVAL_PENDING: maker proposal recorded
      APPROVAL_PENDING --> REJECTED: evidence/policy rejects
      APPROVAL_PENDING --> APPROVED: authorized decision + amount guard
      APPROVED --> SUBMISSION_PENDING: local attempt persisted
      SUBMISSION_PENDING --> SUBMITTED: provider acknowledges request
      SUBMISSION_PENDING --> SUBMISSION_UNKNOWN: timeout after possible acceptance
      SUBMISSION_UNKNOWN --> PROCESSING: provider fetch/webhook finds refund
      SUBMISSION_UNKNOWN --> RETRY_REVIEW: proven not submitted
      SUBMITTED --> PROCESSING: provider reports processing
      PROCESSING --> PROCESSED: provider final success + reconciliation
      PROCESSING --> FAILED: provider final failure
      FAILED --> RETRY_REVIEW: operator/Finance review
      RETRY_REVIEW --> SUBMISSION_PENDING: new attempt ID approved
      PROCESSED --> [*]
      REJECTED --> [*]

Figure 11-2. Refund state machine — rendered view of the Mermaid source above.

<img src="media/image3.png" title="Figure 11-2 Refund lifecycle" style="width:3.4in;height:8.50165in" alt="Refund state machine showing request, review, approval, provider submission pending/unknown, pending, processed, failed and retry review." />

| **Transition**                                | **Guard / invariant**                                                                          | **Actor**                       |
|-----------------------------------------------|------------------------------------------------------------------------------------------------|---------------------------------|
| REQUESTED -\> PROPOSED                        | Original payment captured; idempotency key unique; amount \> 0 and remaining balance available | Refund service                  |
| PROPOSED -\> APPROVAL_PENDING                 | Maker proposal recorded with reason, item scope and amount                                    | Finance Maker                   |
| APPROVAL_PENDING -\> APPROVED                 | Evidence, reason, item scope, tax/credit-note result and required Checker approval complete    | Case reviewer / Finance Checker |
| APPROVED -\> SUBMISSION_PENDING               | Create immutable RefundAttempt ID and reserve pending refundable amount                        | Refund service                  |
| SUBMISSION_PENDING -\> SUBMISSION_UNKNOWN     | Provider timed out after possible acceptance                                                   | Refund adapter                  |
| SUBMISSION_UNKNOWN -\> PROCESSING / RETRY_REVIEW | Fetch provider state; never create a new attempt until proven safe                          | Reconciliation worker / Finance |
| PROCESSING -\> PROCESSED                      | Provider final success validated and ledger journal posted/reconciled                          | Payment + Finance               |
| PROCESSING -\> FAILED                         | Provider final failure; previous attempt preserved                                             | Payment adapter                 |
| FAILED -\> RETRY_REVIEW                       | Reason and new provider attempt strategy approved                                              | Finance Maker/Checker           |

At all times: sum(successful refunds + pending/submission-unknown refunds) cannot exceed captured amount. Database row lock on payment refundable balance and unique provider refund ID prevent concurrent over-refund. A new attempt ID is created only after prior provider state is known; each refund outcome is reconciled against provider records. Order state is updated by consuming the payment/refund event, not by direct Refund module writes.

## 11.11 Additional concurrency and invariant controls

> • Order cap: quote snapshot stores capRuleVersion and totalMinor; order conversion locks the quote, validates not-converted and rechecks final payable \<= configured cap. Unique quote_id on orders prevents concurrent double conversion. Cap config update uses version/If-Match and effectiveAt.
>
> • Idempotency: DB unique key on principal + operation + scope + key; canonical payload hash binds request. Concurrent duplicates serialize on the key row; see §9.9.
>
> • Refund balance: lock the PaymentIntent/refundable-balance record and sum pending plus successful refunds inside one transaction before approval/attempt creation.
>
> • Payout: lock SupplierPayable rows in deterministic UUID order; ensure payable cannot be allocated to two active payouts; unique payable allocation and payout intent scope enforce no double payment.
>
> • Beneficiary version: payout snapshots bind immutable beneficiaryVersionId; bank-change holds block new proposals/submissions but do not rewrite in-flight instructions.
>
> • Ledger: lock journal header, validate currency-wise balance, unique sourceEventId/templateVersion, and immutable POSTED rows. No cross-module direct writes.

# 12. Event-driven processing and integrations

## 12.1 Transactional outbox

Insert an outbox event in the same PostgreSQL transaction as the owning aggregate state change. Dispatcher claims a small batch with lease/locking, publishes to SQS and stores delivery metadata. SQS Standard is at-least-once and may be out of order; all consumers must be idempotent and compare aggregate versions. Never rely on message order as the only state guard.

## 12.2 Event envelope

    {
      "eventId": "019...",
      "eventType": "payment.captured",
      "schemaVersion": 1,
      "occurredAt": "2026-12-20T10:15:30Z",
      "recordedAt": "2026-12-20T10:15:31Z",
      "aggregateType": "PaymentIntent",
      "aggregateId": "019...",
      "aggregateVersion": 4,
      "correlationId": "019...",
      "causationId": "019...",
      "tenantId": null,
      "actorRef": "system:razorpay-webhook",
      "payload": {}
    }

Schemas are JSON Schema under source control. Additive compatible changes within a major schema version; semantic changes or new required fields require a new event/schema major.

## 12.3 Core events

| **Event**                         | **Producer**   | **Consumers**                                        |
|-----------------------------------|----------------|------------------------------------------------------|
| `seller.verification_approved`    | Compliance     | Seller, Catalogue, Notification, Audit               |
| `seller.status_changed`           | Seller         | Catalogue, Procurement, Search, Analytics            |
| `catalogue.product_published`     | Catalogue      | Search, Cache, Analytics                             |
| `catalogue.product_unpublished`   | Catalogue      | Search, Cache, Analytics                             |
| `catalogue.search_terms_changed`  | Catalogue      | Search vocabulary/index worker                       |
| `pricing.price_version_published` | Pricing        | Checkout, Search, Analytics                          |
| `inventory.reservation_created`   | Inventory      | Order, Analytics                                     |
| `inventory.reservation_released`  | Inventory      | Order, Analytics                                     |
| `order.created`                   | Orders         | Payment, Procurement, Notification, Analytics. Procurement persists Seller PO records in `CREATED` and does not notify Sellers. |
| `payment.captured`                | Payments       | Orders, Ledger, Procurement, Notification, Analytics. Procurement transitions persisted POs to `SENT_TO_SELLER` and notifies Sellers. |
| `payment.failed`                  | Payments       | Orders, Inventory, Procurement, Notification. Unpaid Seller POs are cancelled or expired and never become Seller-actionable. |
| `payment.refund_processed`        | Payment/Refund | Ledger, Orders, Notification, Analytics              |
| `seller_po.created`               | Procurement    | Analytics, Admin fulfilment projection. Persist `CREATED` records; do not notify Sellers. `procurement.po_created` is a withdrawn alias. |
| `order.confirmed`                 | Orders         | Procurement, Notification, Analytics. Transition persisted POs to `SENT_TO_SELLER` and notify Sellers after verified capture. |
| `shipment.created`                | Fulfilment     | Orders, Notification, Analytics                      |
| `shipment.tracking_updated`       | Fulfilment     | Buyer timeline, Notification                         |
| `obd.accepted`                    | OBD            | Orders, Payables, Ledger, Notification               |
| `obd.refused`                     | OBD            | Cases, Orders, Finance hold, Notification            |
| `call.session_scheduled`          | Calls          | Buyer/Seller/Admin notification                      |
| `payable.eligible`                | Payouts        | Finance Ledger, Admin dashboard                      |
| `payout.submitted`                | Payouts        | Ledger, Notification, Reconciliation                 |
| `payout.processed`                | Payouts        | Ledger, Seller timeline, Reconciliation              |
| `search.task_succeeded`           | Search         | Search sync ledger, monitoring                       |
| `notification.delivery_failed`    | Notifications  | Admin exception queue                                |

## 12.4 Inbox and webhook intake

1.  Receive raw bytes on dedicated provider endpoint.
2.  Enforce body-size and content-type limits.
3.  Verify provider signature using versioned secret and constant-time comparison.
4.  Extract provider event ID; persist payload hash, signature result, raw restricted payload reference, received time and state in inbox.
5.  Unique provider + event ID prevents duplicate side effects.
6.  Return 2xx only after durable inbox commit; ACK target under 2 seconds, hard 5 seconds.
7.  Worker processes asynchronously and updates state through module use case.
8.  Duplicate events return safe 2xx without repeated side effect. Out-of-order event cannot regress captured/refunded or other terminal state.
9.  Poison events go to DLQ/exception queue with replay controls.

## 12.5 Provider adapters

| **Adapter**  | **Responsibility**                                                            | **Security/reliability**                                                                                   |
|--------------|-------------------------------------------------------------------------------|------------------------------------------------------------------------------------------------------------|
| Razorpay PG  | Create provider order, verify checkout signature, fetch payment, issue refund | Key Secret server-only, webhook HMAC, strict amount/order/currency checks, no blind retry                  |
| RazorpayX    | Contact/fund account/payout lifecycle                                         | Credentials server worker only, egress IP allow-list, payout idempotency, maker/checker, reconcile unknown |
| Delivery     | Shipment create, label, tracking and OBD evidence/events                      | Signed webhooks, stable command reference, OBD capability check before dispatch                            |
| Agora        | Token/session generation, participant/session event intake                    | Certificate secret server-only, short token, Admin-first, recording off                                    |
| S3/Document  | Upload session, quarantine, clean promotion, evidence access                  | Private buckets, KMS, object versioning, malware scan, short presigned URLs                                |
| Meilisearch  | Product projection indexing, task polling, reindex/swap                       | Private network, least-privilege keys, DB remains source of truth                                          |
| Notification | SMS/OTP/transactional messages/email/push                                     | Versioned templates, DLT/provider configuration, bounded retries, no sensitive payload                     |

## 12.6 Worker delivery, retry and DLQ contracts

The mapping in §2.10 is normative for initial deployment. Use exponential backoff with full jitter for transient dependency failures and a bounded max receive count configured per queue. No consumer may acknowledge before its database side effect commits. A consumer transaction writes the inbox/deduplication record and owning module state/outbox atomically where they share the database; for external side effects it persists an operation intent before the call.

| **Failure class**                            | **Handling**                                                               | **Retry / terminal action**                                                 |
|----------------------------------------------|----------------------------------------------------------------------------|-----------------------------------------------------------------------------|
| Transient network / 5xx / throttling         | Retry with exponential backoff + full jitter; respect provider Retry-After | Bounded max attempts; queue redelivery then DLQ                             |
| Unknown financial outcome                    | Persist UNKNOWN and reconcile provider by original ID/receipt              | Do not issue new payment/payout/refund key; Finance exception if unresolved |
| Invalid signature / schema / forbidden scope | Reject; preserve safe metadata and security event                          | No automatic retry; quarantine and security review                          |
| Business conflict / stale aggregateVersion   | Re-read owner state and evaluate current transition                        | Acknowledge only if stale event safely superseded; otherwise DLQ            |
| Poison / deterministic adapter error         | Capture error class, eventId and restricted payload reference              | DLQ; operator dry-run, approved replay preserving eventId                   |
| Dependency outage                            | Circuit breaker; keep durable message/inbox state                          | Fallback only as defined in owning module; no cross-domain corruption       |

DLQ replay requires operator role, reason code, ticket, dry-run preview for financial topics, batch size limit, original eventId and payload hash. Replay is a new processing attempt, not a new business event. Alerts include queue name, oldest age, receive count, DLQ depth, owner and runbook. Outbox oldest unpublished \>10 minutes, payment webhook backlog \>5 minutes, general queue \>10 minutes, analytics/search \>15 minutes are initial HLD alarm baselines.

## 12.7 Consent and privacy events

| **Event**                   | **Producer**                | **Consumers / effect**                                                                  |
|-----------------------------|-----------------------------|-----------------------------------------------------------------------------------------|
| consent.granted             | Identity / Consent          | Notification preferences, privacy evidence, audit                                       |
| consent.withdrawn           | Identity / Consent          | Notification suppression, marketing processor, analytics preference, audit              |
| terms.accepted              | Identity                    | Terms evidence/read models, audit                                                       |
| privacy_notice.acknowledged | Identity                    | Privacy evidence, audit                                                                 |
| privacy.deletion_requested  | Identity / Privacy workflow | Privacy orchestration, session revocation, case queue, audit                            |
| privacy.deletion_completed  | Privacy workflow            | Search/cache/analytics suppression, downstream processor deletion tasks, audit manifest |

## 12.8 Seller SUSPENDED / BLOCKED event fan-out

Seller remains owner of Seller status. A committed status transition writes \`seller.status_changed\` with priorStatus, newStatus, reasonCode, effectiveAt, sellerId and aggregateVersion. For SUSPENDED or BLOCKED emit \`seller.suspended\` / \`seller.blocked\` as explicit semantic events (schema v1), in the same outbox transaction as status history.

| **Consumer**      | **Required action**                                                                                                       | **Failure behaviour**                                                      |
|-------------------|---------------------------------------------------------------------------------------------------------------------------|----------------------------------------------------------------------------|
| Catalogue         | Mark Seller offers/listings unavailable or moderation-held via Catalogue owner command; retain product facts/history      | Retry; public search must fail closed for suspended/blocked seller offers  |
| Search            | Remove affected Seller offers/products from Buyer/Guest index; keep version guard                                         | DB is source of truth; search projection reconciles hourly                 |
| Inventory         | Block new reservations; retain existing stock movements/reservations for order reconciliation                             | Do not release reserved stock solely because Seller suspended              |
| Procurement       | Block new Seller PO acceptance/dispatch actions; classify existing open POs for Admin exception review                    | Do not silently cancel Buyer orders or POs; preserve in-flight commitments |
| Payouts           | Place future/unsubmitted payables/payouts on hold pending compliance review; preserve in-flight provider payout reference | Never redirect submitted payout; reconcile status                          |
| Notifications     | Notify Seller and assigned Seller Ops with safe reason/category; no restricted reviewer notes                             | Retry bounded; delivery state separate from Seller state                   |
| Audit / Analytics | Persist immutable decision and aggregate projection                                                                       | Audit is mandatory; analytics may lag                                      |

## 12.9 Refund events and ledger hand-off

Emit \`refund.requested\`, \`refund.approved\`, \`refund.submitted\`, \`refund.status_unknown\`, \`refund.processed\` and \`refund.failed\` with RefundCase ID, RefundAttempt ID, paymentId, amountMinor, currencyCode, status, reasonCode, sourceCaseId and schemaVersion. Only \`refund.processed\` supported by trusted provider evidence triggers the final refund journal and Order/Cases projections. Duplicate events are ignored by eventId and source business identity.

## 12.10 Tax and invoice events

Emit \`tax.rule_version_published\`, \`tax.invoice_number_reserved\`, \`tax.invoice.issued\`, \`tax.einvoice.submitted\`, \`tax.einvoice.registered\`, \`tax.einvoice.failed\`, \`tax.credit_note.required\` and \`tax.credit_note.issued\`. These events carry ruleVersion, legalEntityRef, invoiceRef, sourceOrderRef, taxDocumentRef, effectiveAt and status, but never expose secret tokens or unnecessary personal identifiers. IRN/QR references remain access-controlled. Rule publication requires Tax Owner approval and audit.

## 12.11 Payment capture/void reconciliation events

Emit \`payment.authorized\`, \`payment.capture_requested\`, \`payment.captured\`, \`payment.capture_failed\`, \`payment.capture_unknown\`, \`payment.void_requested\`, \`payment.voided\`, \`payment.void_unknown\`, \`payment.failed\` and \`payment.expired\`. Each event contains paymentId, providerOrderId/paymentId references where known, attemptId, amountMinor, currencyCode, priorState, newState, evidenceRef and aggregateVersion. Consumers treat only verified \`payment.captured\` as fulfilment-enabling.

# 13. Security, privacy and threat controls

## 13.1 Data classification

| **Class**    | **Examples**                                                                                                     | **Controls**                                                                |
|--------------|------------------------------------------------------------------------------------------------------------------|-----------------------------------------------------------------------------|
| Public       | Published product content/category/public media                                                                  | Moderated, public derivative/CDN only                                       |
| Internal     | IDs, aggregate metrics, operational status                                                                       | Authenticated least-privilege access                                        |
| Confidential | Business profile, orders, procurement cost, support case                                                         | Encryption in transit/at rest, role-scoped API, avoid logs                  |
| Restricted   | PAN, restricted GST/KYC data, bank details, KYC/FSSAI documents, addresses, phone/email, tokens, payment payload | Envelope/field protection, masking, purpose access, audit, narrow retention |

## 13.2 Authentication and sessions

- Cognito User Pool provides credential/token lifecycle; Identity module maps Cognito `sub` to internal user ID.
- Mobile phone OTP with attempt limits, resend cooldown and device/IP velocity.
- Short-lived access token (HLD target 10 minutes) and refresh-token rotation with reuse detection/revocation.
- Admin has dedicated security policy, MFA and shorter idle timeout.
- Role switching invalidates prior role-version claim and issues refreshed claims; every API rechecks DB grants/resource scope.
- Revoke on account suspension, role change/revocation, recovery, suspicious activity, Admin removal or security incident.

## 13.3 Authorization

Use RBAC for function/role and ABAC for resource ownership, Seller ID, Buyer ID, region, assigned case, status, amount, sensitivity, purpose and step-up. Deny by default. RLS is the final database enforcement layer for Seller rows. Admin break-glass is time-bound, reason-coded and audited.

## 13.4 Payment boundary

Use Razorpay Standard Checkout; do not collect/store card PAN or CVV in app/backend. Razorpay Key Secret, webhook secret and RazorpayX credentials exist only in Secrets Manager/server runtime. App receives Key ID and provider order ID only. PCI assessment category must be determined by acquirer/QSA against the exact checkout SDK and data flow; no SAQ claim is made by this LLD.

## 13.5 Document security

`create upload session -> presigned PUT to quarantine bucket -> checksum/type/size validation -> malware scan -> promote to clean bucket/prefix -> document state CLEAN -> reviewer access`.

- Upload URL target expiry: 5 minutes; view URL target expiry: 2 minutes.
- Single-purpose, object-key-scoped, non-durable URL; never store full presigned URL as document identity.
- Reject disallowed executable/archive formats and MIME/extension mismatch.
- Malware-positive object stays quarantined and cannot be reviewed/used.
- Evidence access is purpose-based and audited.

## 13.6 Privacy lifecycle

Maintain purpose-specific notice versions and consent records where consent is the selected legal basis. Separate transaction processing from optional marketing/analytics. Support access/correction/erasure/grievance requests with identity verification and legal-hold checks. Financial/audit/legal records may require retention; apply permitted pseudonymization/redaction rather than blind cascades. Retention periods and statutory applicability must be approved for the actual operating entity. This LLD is not legal advice.

## 13.7 Web and mobile security

**Admin web:** CSP nonce/hash, HSTS, `X-Content-Type-Options: nosniff`, strict Referrer-Policy, Permissions-Policy, frame denial, exact CORS, Secure/HttpOnly/SameSite cookies and CSRF token for state changes.

**API:** DTO/schema validation, max body/depth, parameterized SQL, SSRF protection, open redirect allow-list, output encoding, rate limiting, upload quarantine and safe errors.

**Mobile:** secure OS key storage, no provider secrets, TLS/certificate validation appropriate to platform, PII-free logs, minimum supported app version, rooted/jailbroken risk signal where proportionate, MASVS-aligned testing.

## 13.8 STRIDE threat map

| **Boundary/threat**                       | **Controls**                                                                                                  |
|-------------------------------------------|---------------------------------------------------------------------------------------------------------------|
| Mobile-\>API token theft/replay/tampering | TLS, short tokens, refresh rotation, WAF, rate limit, backend authorization                                   |
| Buyer/Seller IDOR/cross-tenant leak       | ABAC + RLS + tenant-bound cache/cursor/export + negative tests                                                |
| API-\>DB SQL injection/overprivilege      | Parameterized SQL, DB roles, RLS, constraints, query audit                                                    |
| API-\>Razorpay amount/key tampering       | Server-calculated amount, Secret Manager, signature/fetch verification, idempotency, captured-only fulfilment |
| Provider-\>webhook forgery/replay         | Raw-body HMAC, unique event ID, inbox, transition guards                                                      |
| Admin-\>Finance insider risk              | MFA, maker/checker, beneficiary versioning, limits, audit, break-glass                                        |
| Object storage leak/malware               | Private bucket, KMS, presigned scope, quarantine, scan, access audit                                          |
| Search tenant filter bypass               | Server-derived scope, tenant tokens/filters, no restricted fields in index, backend detail authorization      |
| CSV/formula injection                     | Escape untrusted cells in exports; column allow-list; export audit                                            |
| SSRF from URL fetch                       | No arbitrary URL fetch; allow-list host/protocol; resolve and block private/link-local ranges                 |

## 13.9 KMS key custody and payout-bank decryption controls

Mechanism: AWS KMS envelope encryption with a customer-managed symmetric KMS key in the production account. Generate a unique AES-256 data key for each new beneficiary version; encrypt account number and restricted beneficiary fields using AES-256-GCM with beneficiaryId/version as authenticated additional data. Persist ciphertext, nonce, authentication tag, encrypted data key and key ARN/version. Store no plaintext in DB, logs, queue, cache, search, analytics or API DTOs.

| **Control**          | **Implementation**                                                                                                                                                                                                                                                   |
|----------------------|----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------|
| Key custodian        | Cloud/Platform Security owns KMS key policy, key aliases, rotation, backup/availability and key retirement approvals; duties separated from Finance Maker/Checker.                                                                                                   |
| Rotation             | \[ASSUMPTION — requires confirmation\] Enable annual automatic KMS rotation where supported; emergency rotate/revoke after compromise; re-encrypt records as a controlled migration when required. Preserve old key versions while encrypted records depend on them. |
| Decryption principal | Dedicated payout execution worker IAM role only; no API task, Seller app, Admin web or ordinary Finance user has kms:Decrypt.                                                                                                                                        |
| Decryption guard     | Worker loads approved payout, verifies Maker != Checker, MFA/step-up evidence, active beneficiary version, no hold, amount/beneficiary hash and approved operation ID before KMS decrypt.                                                                            |
| Memory handling      | Decrypt only in worker memory immediately before provider submission; no disk/temp/log/trace; clear mutable buffers after use; never place bank data in SQS.                                                                                                         |
| Break-glass          | Two-person Security Incident Commander + Finance Head approval, ticket and reason; \[ASSUMPTION — requires confirmation\] 30-minute scope-limited grant; post-event review and key policy restoration.                                                               |
| Audit                | Emit bank_data.decrypt_authorized, payout.beneficiary_hold_override, security.break_glass_granted/revoked, key.rotation.started/completed; record actor, approvers, target version, purpose, correlation ID and outcome; no plaintext.                               |

Payout submission remains disabled until KMS policy, worker identity, envelope-encryption test, key-rotation rehearsal, independent Finance Checker and break-glass runbook pass. See gates P-12 and P-04.

## 13.10 Canonical audit schema and mandatory audit actions

    audit_event {
      auditEventId: UUIDv7,
      eventType: string,
      actorId: UUID | systemPrincipal,
      actorRole: string,
      action: string,
      targetType: string,
      targetId: UUID,
      tenantId: UUID | null,
      purposeCode: string,
      reasonCode: string,
      beforeRef: string | null,
      afterRef: string | null,
      disclosedFieldNames: string[],
      sourceIpHash: bytes,
      deviceRef: string | null,
      occurredAt: TIMESTAMPTZ,
      requestId: UUID,
      correlationId: UUID,
      traceId: string,
      outcome: string,
      previousHash: bytes,
      eventHash: bytes,
      manifestId: UUID | null
    }

Before/after references point to immutable, access-controlled snapshots or redacted hashes; never duplicate plaintext PAN, full account number, OTP, token, full address or raw KYC document into the audit row. Store IP as a keyed hash or privacy-approved representation; deviceRef is pseudonymous. Audit writer is a dedicated module identity; other modules submit audit intent through outbox. The existing append-only hash chain and KMS-signed daily manifest remain.

| **Mandatory action**                            | **Required audit event / attributes**                                                                                                     |
|-------------------------------------------------|-------------------------------------------------------------------------------------------------------------------------------------------|
| Role grant/revoke, Admin creation/removal       | identity.role_grant.changed; subject, scope, old/new role, grantor, approver, expiry                                                      |
| Bank beneficiary create/change/reveal/decrypt   | beneficiary.change.requested/verified/activated; bank_data.decrypt_authorized; beneficiary version, purpose, approver, masked suffix only |
| Refund proposal/approval/submission/retry       | refund.proposed/approved/submitted/retry_review; payment/refund refs, amount, reason, maker/checker                                       |
| Payout proposal/approval/submission/reversal    | payout.proposed/approved/submitted/reversed; payable IDs, amount, beneficiary version, maker/checker/provider ref                         |
| Restricted document view/download               | document.view.authorized/document.downloaded; document ref, case assignment, purpose, viewer, outcome                                     |
| Sensitive field reveal/export                   | data.disclosure.requested/granted/denied; field names, target, reason, case/export job ID                                                 |
| Configuration/feature/tax/payable rule change   | platform.config.changed / tax.rule_version_published; prior/new version, effectiveAt, approver                                            |
| Break-glass and access review                   | security.break_glass_granted/revoked; ticket, two approvers, scope, expiry, actions taken                                                 |
| Consent, deletion, recovery, session revocation | consent.granted/withdrawn, privacy.deletion_requested/completed, identity.session.revoked; purpose and evidence refs                      |

## 13.11 Data retention schedule and deletion controls

No retention period may be inferred from this technical design as a legal requirement. The following table provides system handling and assigns every period that requires legal approval. Until a specific value is approved, destructive purge is disabled and records are kept in restricted storage under access logging and legal-hold controls.

| **Entity**                                     | **Retention period**                                                                              | **Legal basis / decision owner**                                                 | **Deletion mechanism**                                                                                                        | **Operational owner**     |
|------------------------------------------------|---------------------------------------------------------------------------------------------------|----------------------------------------------------------------------------------|-------------------------------------------------------------------------------------------------------------------------------|---------------------------|
| KYC / GST / PAN / FSSAI documents              | \[PENDING — OWNER: Legal Counsel + Compliance Head — DUE: DATE TBD — escalate to COO\]            | Purpose, applicable law, contractual and dispute requirements to be confirmed    | S3 quarantine/clean object lifecycle only after legal-hold and retention approval; redact/scrub subject links where permitted | Compliance + Privacy      |
| Bank beneficiary data                          | \[PENDING — OWNER: Legal Counsel + Finance Controller — DUE: DATE TBD — escalate to CFO\]         | Payout, accounting, fraud and dispute obligations to be confirmed                | Revoke active version; crypto-shred only after all retention/legal holds expire and no payout reconciliation depends on it    | Finance + Cloud Security  |
| Orders / invoices / transaction records        | \[PENDING — OWNER: Indirect Tax Counsel + Finance Controller — DUE: DATE TBD — escalate to CFO\]  | Tax/accounting/consumer dispute requirements for actual seller-of-record model   | Retain immutable snapshots; pseudonymize personal fields where allowed; no cascade delete                                     | Finance                   |
| Audit and security logs                        | \[PENDING — OWNER: Security Officer + Privacy Officer — DUE: DATE TBD — escalate to CTO\]         | Security accountability, incident evidence and applicable retention requirements | Append-only partition archive; signed daily manifests; purge only approved expired partitions                                 | Security / Audit          |
| OBD evidence / delivery photos or signature    | \[PENDING — OWNER: Legal Counsel + Logistics Head — DUE: DATE TBD — escalate to COO\]             | Delivery dispute/contractual evidence and data minimization                      | Private S3; purpose-bound access; delete/redact after legal-hold check and approved lifecycle                                 | Logistics + Privacy       |
| Call recordings                                | Disabled by default; no recording data created                                                    | No recording purpose approved for launch                                         | Feature flag OFF; no media storage path. Any later activation requires consent, retention and security ADR                    | Call Operations + Privacy |
| Notification delivery content/attempt metadata | \[ASSUMPTION — requires confirmation\] 12 months technical default; shorten where policy requires | Service delivery proof, abuse troubleshooting and user preference                | Partition expiry/metadata minimization; message body not retained unless essential                                            | Notification Operations   |
| OTP challenge and anti-abuse metadata          | Challenge 5 minutes; metadata \[ASSUMPTION — requires confirmation\] 30 days                      | Authentication/fraud prevention; provider contract review                        | Expire challenge promptly; purge or aggregate metadata after approved window                                                  | Identity / Security       |
| Search query logs                              | \[ASSUMPTION — requires confirmation\] 30 days then aggregate/anonymize                           | Product analytics and search quality; exclude direct identifiers                 | Partition expiry; query text redaction and aggregation                                                                        | Search / Analytics        |
| Privacy requests and consent evidence          | \[PENDING — OWNER: Privacy Officer / Legal Counsel — DUE: DATE TBD — escalate to COO\]            | Evidence of notice, consent withdrawal, grievance and deletion response          | Append-only evidence; legal-hold-aware pseudonymization after approved retention                                              | Privacy Officer           |

Retention configuration is effective-dated, versioned and approved; every scheduled deletion produces a jobId, candidate count, legal-hold exclusion report, result manifest and audit event. No table is physically purged merely because an account is closed. The privacy owner approves each data category and downstream processor deletion contract.

## 13.12 SIM-swap, recycled-number and account takeover risk

Risk engine consumes available provider/telecom SIM-swap or number-reassignment signals only under a signed provider contract and lawful purpose. High-risk signal blocks phone number change, account recovery, beneficiary change and payout execution pending step-up/manual review. Recycled-number event never transfers an existing account to the new subscriber automatically; require approved recovery identity proofing, previous-session revocation, old-channel notifications where possible, and a recorded reviewer decision. When no risk signal is available, apply velocity/device anomaly controls and treat number ownership alone as insufficient for changing payout destination. Provider-specific signal source is \[PENDING — OWNER: Identity Product Owner + Procurement — DUE: DATE TBD — escalate to CTO\].

# 14. Reliability, observability and performance

## 14.1 Initial capacity baseline (targets to validate)

| **Metric**                 | **HLD initial target** |
|----------------------------|------------------------|
| Daily guest/Buyer visitors | ~1,000                 |
| Peak concurrent users      | 200                    |
| Sustained API RPS          | 50                     |
| Burst API RPS              | 100                    |
| Orders/day                 | 100                    |
| Peak checkout creation     | 10/minute              |
| Payment attempts/hour      | 300                    |
| Active product documents   | 25,000                 |
| Planning DB growth         | 25 GB/year             |
| Object storage growth      | 250 GB/year            |

These are load-test baselines, not claims of achieved throughput.

## 14.2 SLO targets

| **Service**               | **Initial objective**                                                    |
|---------------------------|--------------------------------------------------------------------------|
| Core API availability     | 99.9% monthly target                                                     |
| Search availability       | 99.5% initial target, independent of core transaction SLO                |
| DB-backed API read p95    | \<= 300 ms excluding third-party calls                                   |
| Ordinary domain write p95 | \<= 500 ms excluding provider calls                                      |
| Payment intent API p95    | \<= 2 seconds when provider responds; otherwise explicit pending/unknown |
| Search p95                | \<= 300 ms under agreed profile                                          |
| Search freshness p95      | \<= 60 seconds from product commit                                       |
| Notification enqueue p95  | \<= 5 seconds from business outbox commit                                |
| DB RPO                    | 15 minutes target                                                        |
| Restore/failover RTO      | 2 hours target                                                           |

Do not claim these SLOs achieved until measured in a representative environment.

## 14.3 Circuit breakers and provider timeout policy

| **Provider**   | **Connect/read timeout** | **Retry**                                                        | **Failure mode**                              |
|----------------|--------------------------|------------------------------------------------------------------|-----------------------------------------------|
| Razorpay PG    | 2s / 5s                  | No blind retry for order create; fetch/reconcile unknown         | Payment stays pending/unknown                 |
| RazorpayX      | 2s / 5s                  | No blind payout resubmit; fetch first                            | `SUBMISSION_UNKNOWN`, Finance queue           |
| Carrier        | 2s / 8s                  | Retry idempotent status calls; create only with stable reference | Shipment queued, dispatch blocked until AWB   |
| Agora          | 2s / 5s                  | Retry room/token create only with session idempotency            | Reschedule call; order unaffected             |
| SMS/email/push | 2s / 5s                  | Three bounded retries with backoff                               | Durable queue/DLQ                             |
| Meilisearch    | 1s / 2s                  | One short transient retry                                        | Search 503; category browse/checkout continue |

## 14.4 Health endpoints

- `/health/live`: process liveness only.
- `/health/ready`: critical dependencies needed for owned route classes.
- `/health/dependencies`: monitoring-only dependency breakdown.

Search failure marks Search degraded but does not make the core API unready. Notification failure never blocks order/payment commits. Payment provider outage may block new intents but must not block payment status reads or webhook persistence.

## 14.5 Logs, metrics and traces

Structured fields: timestamp, level, service, environment, requestId, correlationId, traceId, pseudonymous actorRef, role, tenantRef, operation, resourceRef, result, latencyMs, errorCode, providerRef (never credentials), eventId and schemaVersion.

Never log OTP, access/refresh tokens, Key Secret, webhook secret, PAN, CVV, full bank account, full address, raw restricted complaint evidence or raw provider payload. Business audit events are separate from diagnostic logs. Errors and financial audit events are never sampled.

## 14.6 Alerts and operational ownership

- P1: ledger/payment corruption, duplicate payout, cross-tenant leak, auth bypass, primary DB outage, invalid signature accepted.
- P2: webhook backlog, payout stuck, OBD processing outage, high API error rate, provider failures, queue backlog threshold breach.
- P3: slow query, notification failures, Seller onboarding SLA breach.
- P4: non-urgent dashboard/report issue.

Every alert requires owner, severity, runbook, acknowledgement target and escalation path.

## 14.7 Search availability, staleness and rebuild operations

Meilisearch CE remains single-node and non-critical. Search index is rebuildable from authoritative Catalogue/Pricing/Inventory projections in PostgreSQL. Search outage returns 503 SEARCH_UNAVAILABLE for full-text queries; category browse and product detail have PostgreSQL fallback paths, and checkout/payment/orders continue. \[ASSUMPTION — requires confirmation\] Operational rebuild SLA target is 4 hours after restore authorization. Rebuild runbook: verify DB writer, create a versioned shadow index, apply index settings/vocabulary, batch documents from a consistent snapshot plus outbox replay, poll every async task until success, compare document counts and smoke-query relevance, atomically swap, verify p95/error/tenant filters, retain prior index for rollback. Alert at search freshness p95 \>60 seconds for 5 minutes, an individual published product \>5 minutes stale, Meili task failures \>1%/5 minutes, or node health/volume error. Hourly reconciler identifies drift. No search task response \`202 Accepted\` is interpreted as indexed until task state is succeeded.

## 14.8 Operational metric ownership

| **Metric / alert**                   | **Threshold / severity**                                                              | **Owner / runbook**                                 |
|--------------------------------------|---------------------------------------------------------------------------------------|-----------------------------------------------------|
| payment webhook queue age            | \>5 minutes P2; missing captured-state update / suspected duplicate payment P1        | Payment Operations; payment webhook backlog runbook |
| outbox oldest unpublished            | \>10 minutes P2                                                                       | Platform Operations; outbox recovery runbook        |
| general queue oldest message         | \>10 minutes P2; DLQ \>0 on financial queue P1                                        | Queue owner listed in §2.10                         |
| search freshness                     | p95 \>60 sec for 5m P2; individual document \>5m P2                                   | Search Operations; reindex runbook                  |
| payout status unknown                | \> provider SLA / configured reconciliation age P2; duplicate bank debit P1           | Finance Operations; payout unknown runbook          |
| cross-tenant access denial anomaly   | Any successful unauthorized access P1; elevated denials P2                            | Security Officer; access incident runbook           |
| RLS partition / key rotation failure | Missing future partition or KMS decrypt error on active payout P1/P2 per blast radius | DBA / Cloud Security                                |

# 15. Testing and acceptance strategy

## 15.1 Test pyramid

- Domain unit tests: aggregates, value objects, policies, state transitions and calculators.
- Application tests: command orchestration, transaction boundaries, permission and idempotency checks.
- Repository integration tests: PostgreSQL constraints, locking, RLS and migrations using real PostgreSQL test environment.
- Contract tests: OpenAPI, event JSON Schema, provider adapter stubs/sandboxes.
- E2E tests: Buyer/Seller mobile workflows, Admin web workflows, backend lifecycle.
- Security tests: SAST/SCA/secret scan/DAST, penetration test, mobile MASVS review.
- Performance/resilience tests: load, DB failover, replica lag, Redis outage, duplicate/out-of-order SQS, provider timeouts and DLQ replay.

## 15.2 Mandatory functional cases

1.  Buyer OTP success/failure, resend cooldown, brute-force velocity and session rotation/revocation.
2.  Buyer guest browsing; checkout blocked until required profile/address data exists.
3.  Seller onboarding approved/rejected/correction/suspended/expired document.
4.  Seller cannot publish while unapproved; suspension removes Buyer search visibility.
5.  Product create/edit/moderate/publish/unpublish.
6.  Vernacular corpus including English, Hindi/Devanagari and approved transliterations; ambiguous term behavior.
7.  Multi-Seller cart and price/tax version snapshots.
8.  INR 15 lakh cap boundary and final payable inclusive rule.
9.  Concurrent reservation race: requested combined quantity exceeds stock; no oversell and no partial reservation.
10. Payment success, failure, authorization-only, delayed capture, duplicate callback, webhook-before-callback, timeout, wrong amount/order and invalid signature.
11. Refund full/partial/concurrent/over-refund/pending/failed/processed.
12. PO accept/reject/pack/dispatch and carrier event order.
13. OBD OTP success/failure/refusal/missing evidence/duplicate event/provider outage.
14. Call scheduled, Admin absent, no-show, expired token, unauthorized participant and provider disconnect.
15. Payout maker/checker, changed beneficiary, unverified bank, duplicate request, unknown timeout, queued/processing/processed/failed/reversed.
16. Three-way payment settlement and payout bank reconciliation mismatches.

## 15.3 Mandatory security tests

- Buyer IDOR across order/address/payment/case IDs.
- Seller cross-tenant read/write, bulk export, search and object access.
- RLS missing context and pooled-connection context leakage.
- Admin privilege escalation, self-approval, stale version/If-Match and break-glass expiry.
- Webhook bad HMAC, altered raw bytes, replay, duplicate event and oversized body.
- Secret scanning in app bundle, Git, logs and container image.
- S3 presigned URL scope/expiry/object enumeration/malicious upload.
- Meilisearch key isolation and tenant filter enforcement.
- CSP/CORS/CSRF, SSRF, SQLi, XSS, open redirect, path traversal and CSV injection.

## 15.4 Mandatory resilience tests

- RDS failover and RDS Proxy reconnect.
- Read replica lag; sensitive reads stay on writer.
- Redis outage with documented fail-open/fail-closed behavior by operation class.
- SQS duplicate/out-of-order/poison/DLQ replay.
- Provider accepted order/payout but HTTP response timed out; no duplicate side effect.
- Carrier API outage and delayed tracking webhook.
- Meilisearch unavailable: checkout/payment/orders/category browse still work.
- S3 unavailable: payment/order continues; upload fails safely/retries.
- Agora unavailable: call reschedules; order unaffected.

## 15.5 Launch acceptance

No production go-live unless all critical workflow E2E/regression tests pass; no unresolved critical/high vulnerability exists without approved expiring mitigation; payment signatures and webhooks pass; captured-only fulfilment is enforced; reconciliation is tested with real provider reports and bank statement samples; payout requires verified beneficiary and maker/checker; OBD capability is verified for every supported PIN code; search restore/reindex and tenant isolation pass; DB restore meets RPO/RTO in rehearsal; incident/DLQ/payout recovery and data breach runbooks are accessible; privacy notice/retention/statutory setup is approved for the real operating entity.

## 15.6 Measurable test and coverage gates

| **Quality gate**         | **Required threshold before merge/release**                                                                                                                             | **Evidence**                                                       |
|--------------------------|-------------------------------------------------------------------------------------------------------------------------------------------------------------------------|--------------------------------------------------------------------|
| Domain unit tests        | \>= 90% line coverage and \>= 85% branch coverage for Payments, Refunds, Finance, Inventory, Payouts, Identity and Authorization; \>= 80% line for other domain modules | Coverage report by package; branch/transition test report          |
| Critical invariant tests | 100% of enumerated state transitions, amount/currency guards, maker/checker, OBD evidence and RLS deny cases covered                                                    | Traceable invariant-to-test matrix                                 |
| Integration tests        | All migrations, RLS policies, unique constraints, locks and webhook inbox tested against real PostgreSQL; no mocks for DB correctness                                   | CI integration report                                              |
| API contract             | 100% implemented routes present in OpenAPI; schema validation and backward compatibility diff pass                                                                      | OpenAPI 3.x artifact + CI contract report                          |
| Event contract           | 100% event producers/consumers publish registered schemaVersion; compatibility checks and duplicate/out-of-order consumer tests pass                                    | JSON Schema registry + consumer contract report                    |
| Security                 | No unresolved Critical/High issue unless formally risk-accepted with expiry and compensating control; secrets/SAST/SCA/SBOM/DAST pass                                   | Security scan reports, risk register and pen-test closure evidence |
| Load / performance       | At HLD baseline 50 sustained/100 burst API RPS and 50 search RPS; p95 meets §14.2 at representative mix; no oversell/double-post under stress                           | Load report, DB query plans, capacity graphs                       |
| Resilience               | DB failover, replica lag, Redis outage, SQS duplicates/out-of-order, DLQ replay, provider timeout/unknown and Meilisearch outage tests pass                             | Failure-injection report and runbook drill                         |
| Mobile / Admin security  | Mobile MASVS-focused review; Admin CSP/CSRF/session/step-up tests; no tokens in deep links/local storage                                                                | Mobile/web security report                                         |
| Recovery                 | DB PITR restore and object/index restore rehearsal meet RPO 15m / RTO 2h targets                                                                                        | Signed restore test evidence and timestamps                        |

A numeric coverage percentage is necessary but not sufficient: branch/transition coverage and negative authorization tests are mandatory for critical modules. A failed critical gate blocks production deployment.

# 16. CI/CD, migrations, deployment and recovery

## 16.1 Environments

- Local: docker compose/test containers, synthetic data only.
- Dev: isolated shared development cloud and secrets.
- QA: API/contract/integration tests, synthetic/sanitized data.
- Staging: production-like topology, Razorpay Test Mode, carrier sandbox, Agora test app.
- Production: isolated account/VPC/secrets/buckets/provider live credentials; no shared non-production resources.

## 16.2 CI pipeline

Pull request: format/lint/type check, unit tests, module boundary checks, schema/event compatibility, OpenAPI diff, SAST, SCA and secret scan.

Build: reproducible container, SBOM, image scan, signed artifact and provenance.

Deploy Dev: expand migration, compatible deploy, smoke test.

QA: API contract, integration, migration, RLS negative, provider sandbox and webhook replay tests.

Staging: E2E, load profile, backup/restore rehearsal, chaos/failure injection and security scan.

Production: canary/rolling, health check, error-budget monitoring and rollback on critical regression.

## 16.3 Database migration rules

Use expand/migrate/contract: 1. Add nullable/new compatible schema. 2. Deploy code that can read old+new forms. 3. Backfill with idempotent resumable job. 4. Validate counts/invariants. 5. Switch reads/writes. 6. Remove old column/table only in a later release after verification and backup.

No destructive migration in the same release that first stops using the old field. Financial/audit migrations require explicit review and restore test.

## 16.4 Deployment and rollback

- Minimum two API tasks across AZs.
- Separate worker scaling by queue and workload type.
- Graceful shutdown stops new work, completes/releases safe in-flight transactions, stops polling, closes DB pool and exits within ECS grace period.
- Use server-side feature flags for rollout/kill switch; kill switch can block new user commands but cannot rewrite history or stop webhooks/reconciliation.
- Roll back application image if safe; use forward-fix for irreversible migrations. DB restore only under declared incident plan because committed transactions can be lost.

## 16.5 Backup and disaster recovery

- Automated snapshots + point-in-time recovery.
- Target RPO 15 minutes, RTO 2 hours (validate in rehearsal).
- Test database restore and verify order/payment/ledger consistency.
- Back up Meilisearch as convenience, but it must be rebuildable from PostgreSQL projection and vocabulary.
- Preserve audit manifest and signed chain roots in restricted object storage.
- Document S3 versioning/retention, KMS key recovery, secret rotation and provider credential recovery.

## 16.6 Disaster-recovery restore runbook and evidence

Runbook owner: DevOps/SRE Lead; data owner: DBA; security witness: Security Officer. \[PENDING — OWNER: DevOps/SRE Lead — DUE: DATE TBD — escalate to CTO\] Assign named on-call engineers and escalation phone tree before production.

| **Step**                  | **Action**                                                                                                                                     | **Success evidence / stop condition**                               |
|---------------------------|------------------------------------------------------------------------------------------------------------------------------------------------|---------------------------------------------------------------------|
| 1\. Declare               | Incident Commander declares recovery, scope, region/account and RPO/RTO clock; freeze risky writes as incident dictates.                       | Incident ID, severity, start timestamp, communications              |
| 2\. Select recovery point | DBA selects RDS point-in-time recovery within 15-minute RPO target; verify backup integrity and KMS access.                                    | Selected restore time and recovery point documented                 |
| 3\. Restore DB            | Restore into isolated private subnet/cluster; apply network/security group controls; do not route production traffic yet.                      | DB healthy, TLS/KMS, schema and integrity checks pass               |
| 4\. Validate data         | Run schema migration status, journal balance checks, provider-event uniqueness, outbox/inbox consistency, inventory invariants and row counts. | Signed data validation output; discrepancies block cutover          |
| 5\. Restore objects       | Verify S3 versioning/Object Lock and restore required metadata/objects; validate quarantine/clean separation and KMS key availability.         | Sample checksum, access policy and malware state pass               |
| 6\. Rebuild search        | Rebuild Meilisearch from PostgreSQL projection/outbox; verify tenant filters/counts/relevance; search remains degraded until complete.         | Index task success, smoke tests, freshness measure                  |
| 7\. Reconcile money       | Run payment, refund, settlement, payout and bank reconciliation against provider and bank evidence before enabling new financial commands.     | Finance Checker sign-off; unresolved breaks remain held             |
| 8\. Canary cutover        | Route controlled traffic; verify login/role, read/write, payment status, order, Seller RLS, webhook persistence and health.                    | No P1 alert; error budget and data integrity acceptable             |
| 9\. Resume / close        | Incident Commander + DBA + Finance + Security approve resume; document lost/late events and customer impact.                                   | RPO/RTO measured, post-incident review, corrective actions assigned |

Restore rehearsal at least quarterly \[ASSUMPTION — requires confirmation\], and after material database/KMS/object-storage architecture changes. Do not restore over production casually; perform an isolated validation first. Rollback is application rollback/forward-fix unless the Incident Commander declares database recovery with explicit data-loss analysis.

# 17. Implementation sequence and production gates

## 17.1 Delivery phases

| **Phase**                                    | **Scope**                                                                                                        | **Exit criteria**                                                       |
|----------------------------------------------|------------------------------------------------------------------------------------------------------------------|-------------------------------------------------------------------------|
| 0 - Foundation                               | Repository, IaC, AWS baseline, CI, migrations, observability, API conventions                                    | Environments deploy; secrets externalized; health/log/trace works       |
| 1 - Identity/Admin/Compliance                | Cognito mapping, Buyer/Seller profiles, role switch, MFA/RBAC/ABAC, upload quarantine, verification, Admin shell | OTP/session and RLS security tests pass; verification/audit trace works |
| 2 - Catalogue/Inventory/Search/Notifications | Product/SKU/offer, moderation, inventory movements/reservation, Meilisearch projection, notifications            | No oversell; search rebuild and tenant scope tests pass                 |
| 3 - Commerce/Orders                          | Cart, pricing/tax version, quote, cap, multi-Seller order/PO, APIs                                               | All-or-nothing reservation; immutable order snapshot; E2E passes        |
| 4 - Payments/Finance                         | Razorpay collection, verification/webhook/reconciliation, ledger, refunds, payable, RazorpayX maker/checker      | Provider sandbox, ledger balance and reconciliation evidence passes     |
| 5 - Fulfilment/OBD/Calls/Cases               | Carrier adapter, tracking, OBD OTP/evidence, Agora tokens/Admin moderation, complaint/exchange                   | OBD carrier certification and call security tests pass                  |
| 6 - Hardening                                | Load/security/resilience, restore, provider certification, runbooks, canary                                      | All go-live gates pass                                                  |

## 17.2 Operational prerequisites that software cannot create

| **Area**         | **Required external fact**                                                       | **Safe behaviour if absent**                                                      |
|------------------|----------------------------------------------------------------------------------|-----------------------------------------------------------------------------------|
| Legal funds flow | Actual legal entity, seller-of-record/operating contracts and correct funds flow | Do not represent invoices/taxes or go live with unsupported model                 |
| Tax              | Approved HSN/tax/place-of-supply/invoice/credit-note configuration               | Do not invent rate/classification; hold invoice workflow where required           |
| Razorpay PG      | Live merchant account, approved limits/methods, live credentials                 | Test Mode only; no live collection                                                |
| RazorpayX        | Enabled payout product, source account, modes, funding and IP allow-list         | No live payout                                                                    |
| PCI              | Acquirer/QSA assessment for actual SDK/data flow                                 | Do not declare SAQ category or launch card acceptance without scope determination |
| Carrier          | Credentials, coverage, OBD event/evidence, service SLA and certification         | Disable checkout for unsupported PIN codes                                        |
| Agora            | Account/App ID/certificate/region/token auth                                     | Disable/reschedule calls; never issue unsigned tokens                             |
| Messaging        | Approved sender/templates and provider credentials                               | Test provider only; no live OTP/SMS before approval                               |
| Privacy          | Notice, purpose, retention, grievance/DSAR and evidence policies                 | Disable destructive deletion/recording; restrict collection                       |
| Operations       | On-call, escalation, restore, reconciliation and incident contacts               | Do not claim production operations ready                                          |

## 17.3 Production go/no-go checklist

- [ ] HLD/LLD/OpenAPI/event schemas versioned in source control.
- [ ] Module boundary rules enforced by CI.
- [ ] All sensitive database schemas have least-privilege DB roles and RLS tests.
- [ ] Buyer and Seller role grants cannot be self-created by client input.
- [ ] Admin MFA, maker/checker, step-up and field-level reveal audit work.
- [ ] No cross-tenant IDOR in APIs, exports, cache keys, search or object storage.
- [ ] All mutating commands have idempotency coverage.
- [ ] Webhooks verify raw signature and persist inbox before ACK.
- [ ] Payment capture verified by provider evidence; no client callback authority.
- [ ] Inventory oversell/concurrency test passes.
- [ ] Ledger balanced, immutable and duplicate source-event protected.
- [ ] OBD mandatory and certified by serviceable PIN code.
- [ ] Seller address disclosure constrained to carrier label/reference.
- [ ] Refund/payout unknown-state reconciliation verified.
- [ ] Provider failure, SQS duplicate/out-of-order and DLQ replay rehearsed.
- [ ] Search outage does not affect checkout/payment/order core flows.
- [ ] S3 quarantine/malware scan and private view access pass.
- [ ] Backup restore meets target; incident/runbooks on-call tested.
- [ ] Legal/tax/PCI/provider/retention prerequisites signed off by responsible parties.

## 17.4 Production Gate Register — P-01 to P-11 plus v1.1 gates

The task references a separate Table C defining P-01..P-11, but those definitions were not included in the supplied gap-register text. The mappings below are provisional cross-walks to §17.2 “Operational prerequisites that software cannot create” and the P0/P1 additions in v1.1. \[ASSUMPTION — requires confirmation\] Reconcile IDs/descriptions with the authoritative Table C when supplied. Every gate has an owner role and explicit due-date placeholder; no placeholder implies approval.

| **Gate ID** | **Prerequisite**                                                                                                                                                       | **Owner (role)**                                                             | **Due date**                       | **Blocks (feature/launch)**                                             | **Status**                                                             |
|-------------|------------------------------------------------------------------------------------------------------------------------------------------------------------------------|------------------------------------------------------------------------------|------------------------------------|-------------------------------------------------------------------------|------------------------------------------------------------------------|
| P-01        | Approved legal entity, seller-of-record and funds-flow operating contracts                                                                                             | Legal Counsel + Business Owner                                               | \[DATE TBD — escalate to COO\]     | Live commerce, collection and invoicing                                 | PENDING — no legal determination made                                  |
| P-02        | Approved tax master: HSN/SAC, rates, place-of-supply, invoice/credit-note rules, IRN applicability and ECO GST-TCS determination                                       | Indirect Tax Counsel + Finance Controller                                    | \[DATE TBD — escalate to CFO\]     | Tax calculation, tax invoice and launch                                 | PENDING — statutory values not guessed                                 |
| P-03        | Razorpay PG live merchant account, credentials, enabled methods, limits, webhook setup and capture behaviour test                                                      | Payment Operations + Provider Owner                                          | \[DATE TBD — escalate to CTO\]     | Live Buyer collections                                                  | PENDING — Test Mode only                                               |
| P-04        | RazorpayX account, source account, payout mode, allowlisted egress, funding, idempotency and reconciliation                                                            | Finance Operations + Provider Owner                                          | \[DATE TBD — escalate to CFO\]     | Live supplier payouts                                                   | PENDING — no live payouts                                              |
| P-05        | Acquirer/QSA PCI scope assessment against exact React Native SDK and data flow                                                                                         | Security Officer + Acquirer/QSA                                              | \[DATE TBD — escalate to CTO\]     | Live card acceptance                                                    | PENDING — no SAQ classification asserted                               |
| P-06        | Delivery partner contract, PIN-code coverage, shipment API, OBD OTP/agent/evidence payload and certification                                                           | Logistics Operations Lead                                                    | \[DATE TBD — escalate to COO\]     | Dispatch/checkout for unsupported PIN codes                             | PENDING — affected PINs blocked                                        |
| P-07        | Agora account/App ID/certificate/region/token-auth configuration and Admin-first session test                                                                          | Realtime Product Owner + Security                                            | \[DATE TBD — escalate to CTO\]     | Live packaging inspection calls                                         | PENDING — calls disabled                                               |
| P-08        | SMS provider procurement plus TRAI DLT Principal Entity, header, content template and consent-template evidence                                                        | Legal Entity Authorised Signatory + Telecom Compliance + Procurement         | \[DATE TBD — escalate to COO\]     | Live OTP/SMS/transactional SMS                                          | PENDING — test provider only                                           |
| P-09        | Privacy notice, purposes, retention schedule, consent/withdrawal, grievance and DSAR/deletion policy                                                                   | Privacy Officer + Legal Counsel                                              | \[DATE TBD — escalate to COO\]     | Personal-data processing and destructive deletion                       | PENDING — destructive purge disabled                                   |
| P-10        | Penetration test, AppSec closure, RLS tenant-isolation proof, KMS and payout-decryption review                                                                         | Security Officer                                                             | \[DATE TBD — escalate to CTO\]     | Production launch                                                       | PENDING — no Critical/High unresolved without approved risk acceptance |
| P-11        | Named on-call/escalation, backup restore, RPO/RTO rehearsal, financial reconciliation and incident/DLQ runbooks                                                        | DevOps/SRE Lead + DBA + Finance Operations                                   | \[DATE TBD — escalate to CTO\]     | Production launch                                                       | PENDING — operations readiness not claimed                             |
| P-12        | KMS envelope encryption, payout worker role, key rotation, bank-change hold and two-person break-glass rehearsal                                                       | Cloud/Platform Security + Finance Checker                                    | \[DATE TBD — escalate to CTO\]     | Beneficiary activation and live payout execution                        | PENDING — payout decryption remains disabled                           |
| P-13        | Refund adapter sandbox, concurrent over-refund tests, refund reconciliation and approved journal/credit-note template                                                  | Payment Operations + Finance Controller + Tax Counsel                        | \[DATE TBD — escalate to CFO\]     | Live refunds and refund accounting                                      | PENDING — live refund only under controlled test/approval              |
| P-14        | Tax engine rule versions and invoice/IRP/TCS configuration signed off by responsible Tax Owner                                                                         | Indirect Tax Counsel + Finance Controller                                    | \[DATE TBD — escalate to CFO\]     | Checkout tax finalization, invoicing and ECO tax reporting              | PENDING — tax outputs cannot be guessed                                |
| P-15        | Meilisearch single-node restore drill, 4-hour rebuild target evidence and staleness alerts                                                                             | Search/Platform Operations Lead                                              | \[DATE TBD — escalate to CTO\]     | Full-text search production SLO                                         | PENDING — search is non-critical; DB fallback remains                  |
| P-16        | Cognito token/refresh configuration, phone recovery/SIM risk controls, app version enforcement and rate-limit tests                                                    | Identity Product Owner + Security Officer                                    | \[DATE TBD — escalate to CTO\]     | Production authentication and recovery                                  | PENDING — final user pool policy/test evidence                         |
| P-17        | Production RLS, worker per-tenant execution and cross-tenant negative test results                                                                                     | DBA + Security Officer                                                       | \[DATE TBD — escalate to CTO\]     | Any Seller-owned production data access                                 | PENDING — release-blocking security gate                               |
| P-18        | Complete OpenAPI 3.x artifact for every §9 route, request/response/error schema and CI diff validation                                                                 | Backend/API Lead                                                             | \[DATE TBD — escalate to CTO\]     | API implementation merge / public API release                           | PENDING — contract artifact not supplied in v1.1 package               |
| P-19        | Complete event JSON Schema registry, compatibility checks and producer/consumer contract test evidence                                                                 | Backend Integration Lead                                                     | \[DATE TBD — escalate to CTO\]     | Event-consuming worker release                                          | PENDING — schema registry evidence not supplied in v1.1 package        |
| P-20        | Signed DEC-01 principal/agent or reseller model, Seller-of-record, invoice issuer, contracting party and funds-flow contract                                           | Legal Counsel + Business Owner + Finance Controller + Tax Counsel            | \[DATE TBD — escalate to COO/CFO\] | Production checkout, invoice, ledger recognition, margin and funds flow | PENDING — explicit DEC-01 evidence absent                              |
| P-21        | Razorpay PG + RazorpayX live capability matrix, provider/account approvals, idempotency/webhook/refund/payout and reconciliation sandbox certification; Route excluded | Payment Operations + Finance Operations + Provider Owner                     | \[DATE TBD — escalate to CTO/CFO\] | Live Buyer collection, refunds and Seller payout                        | PENDING — account-specific provider evidence absent                    |
| P-22        | Signed INR 15,00,000 per-parent-order cap definition and written provider limits confirmation inclusive of applicable tax/delivery/fees after discounts                | Finance Controller + Product Owner + Legal Counsel + Razorpay Provider Owner | \[DATE TBD — escalate to CFO\]     | Quote/order/payment production activation                               | PENDING — parent cap provider confirmation absent                      |

Gate status meanings: PENDING means no production evidence accepted; IN-PROGRESS means assigned work with evidence not yet accepted; READY means owner and independent reviewer accepted evidence; WAIVED is not available for legal, tax, PCI, OBD, payment security, payout dual-control or RLS gates. A gate owner must attach evidence and a reviewer before status becomes READY.

## 17.5 Table B section verification — V-01 to V-18

| **ID** | **Required content**                                                                              | **Status**             | **Verification / addition**                                                                                                                                                                                                                                                    |
|--------|---------------------------------------------------------------------------------------------------|------------------------|--------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------|
| V-01   | §5 module boundaries and dependency rules                                                         | PRESENT                | Bounded contexts, ownership, cross-module API/event rules and no-circular dependencies exist in §5.                                                                                                                                                                            |
| V-02   | §6 pattern allocation table                                                                       | PRESENT                | OOP principles, pattern matrix, singleton scoping, provider ports/factory already present.                                                                                                                                                                                     |
| V-03   | §7 module contract template                                                                       | PRESENT                | The mandatory module contract template is present in §7.4 and includes ownership, interfaces, invariants, authorization, transactions, events, provider ports, failures, observability, tests and migrations.                                                                  |
| V-04   | §8 DB LLD incl. RLS, partitioning, read replica routing                                           | PRESENT                | Schema ownership, PostgreSQL DDL conventions, RLS DDL/session context, worker/Admin policies, partitioning, and read-replica routing are specified in §8.                                                                                                                      |
| V-05   | §9 API standards incl. idempotency, error model, OpenAPI artifact, webhook signature verification | PRESENT-BUT-INCOMPLETE | API routes, envelope, idempotency and webhook raw signature/inbox existed. Added RFC7807 problem+json, status catalogue and propagation. Full source-controlled OpenAPI 3.x route artifact is tracked as release-blocking P-18 with Backend/API Lead and due-date placeholder. |
| V-06   | §10 end-to-end workflows with failure branches                                                    | PRESENT                | End-to-end checkout, payment, PO/fulfilment, OBD, calls, complaint/refund, tax and integration workflows include failure/unknown branches.                                                                                                                                     |
| V-07   | §11 state machines with transition tables + guards + actors                                       | PRESENT-BUT-INCOMPLETE | Existing lifecycle arrows retained. Added detailed payment and refund Mermaid state machines plus transition guard/actor tables.                                                                                                                                               |
| V-08   | §11 concurrency controls for inventory, cap, idempotency, locking                                 | PRESENT                | Inventory locking, quote-cap conversion, idempotency, refundable balance, payout allocation, optimistic versioning and ledger locking are specified in §8.7–§8.9 and §11.11.                                                                                                   |
| V-09   | §12 outbox/inbox, event catalogue payload versions, retry/DLQ, reconciliation                     | PRESENT-BUT-INCOMPLETE | Outbox, envelope, inbox and core event list existed. Added worker queue map, retry/DLQ contract, consent, suspension, refund, tax and capture event catalogues.                                                                                                                |
| V-10   | §13 threat model, keys, PCI, DPDP, tamper audit, pen-test gate                                    | PRESENT                | Threat controls, KMS payout decryption, PCI/DPDP boundaries, audit tamper-evidence, retention control and pen-test gate are specified in §13 and §17.                                                                                                                          |
| V-11   | §14 capacity, availability, RPO/RTO, SLOs, alerts                                                 | PRESENT                | HLD capacity targets, availability/SLO/RPO/RTO and alert severity/ownership already present; supplemented search/queue alert ownership.                                                                                                                                        |
| V-12   | §15 testing and coverage gates                                                                    | PRESENT                | Test pyramid, mandatory functional/security/resilience suites and measurable coverage/release gates are specified in §15.                                                                                                                                                      |
| V-13   | §16 CI/CD, migrations, rollback, DR runbook + restore test                                        | PRESENT-BUT-INCOMPLETE | CI/CD, expand-migrate-contract, rollback and backup/DR targets existed. Added stepwise restore/validation/reconciliation/canary runbook.                                                                                                                                       |
| V-14   | §17 production gates with named owner + due date + blocking flag                                  | PRESENT-BUT-INCOMPLETE | Added §17.4 gate register. P-01..P-11 mapping is an explicit assumption because referenced Table C definitions were not supplied; P-12..P-19 are v1.1 gates.                                                                                                                   |
| V-15   | Appendix A present and populated                                                                  | PRESENT                | Appendix A is present and populated with the source table catalogue plus v1.1 entity additions.                                                                                                                                                                                |
| V-16   | Appendix B present and populated                                                                  | PRESENT                | Appendix B is present and populated with endpoint groups and v1.1 privacy/auth additions. The executable OpenAPI 3.x artifact is a separate pending CI deliverable tracked as P-18.                                                                                            |
| V-17   | Appendix C present and populated                                                                  | PRESENT                | Appendix C is present and populated with the event catalogue and v1.1 payload additions. Per-event JSON Schema registry files are a separate pending CI deliverable tracked as P-19.                                                                                           |
| V-18   | Appendix D present and populated                                                                  | PRESENT                | Appendix D is present and populated with HLD traceability, market UX reference and technical/security/regulatory references; external legal/provider applicability remains explicitly pending.                                                                                 |

The consolidated Remaining Open Decisions table appears at the end of this LLD. Every item remains tracked against the owner and due date in §17.4 until evidence is accepted.

# 18. Assumptions, decisions and unresolved real-world prerequisites

## 18.1 Explicit LLD assumptions

1.  A single internal user may have Buyer and Seller profiles/roles, with one Buyer profile and one Seller profile per user at launch, consistent with the HLD’s one-to-one profile relationship. Multi-employee Seller accounts require a future ADR and membership model.
2.  Buyer is allowed to browse as Guest; authenticated Buyer profile and delivery address are required before checkout.
3.  Buyer contact/business data is progressively collected and only required when needed by fulfilment, tax, compliance or support.
4.  Seller onboarding is mandatory before listing/publishing an offer; exact legal documents are determined by approved compliance rules.
5.  Admin user provisioning is internal-only; no public Admin sign-up.
6.  Admin detail APIs use role-specific read DTOs and never return raw database entities.
7.  Full bank/PAN/identity document reveal is exceptional, purpose-based, permission-gated and audited.
8.  Refund remains within Payments schema at HLD launch unless ADR formalizes a separate schema owner.

## 18.2 Decisions that require business/legal/provider confirmation

- Actual legal seller-of-record/funds-flow contract.
- Tax applicability, HSN, GST/place-of-supply, invoice and credit-note rules.
- Required Buyer/Seller compliance fields by entity type/product category/jurisdiction.
- Exact provider APIs, versions, webhook event catalogue, payout mode and idempotency support.
- Delivery partner’s OBD OTP/evidence payload, agent identity and PIN-code coverage.
- Privacy notice, data retention periods, deletion/anonymization rules and grievance workflow.
- Admin role assignment approval matrix and monetary approval thresholds.

Do not hardcode these missing facts. Store approved rules as effective-dated, versioned configuration.

## 18.3 Unresolved items and control of assumptions

All unresolved external/legal/provider values must be represented as \`\[PENDING — OWNER: \<role\> — DUE: \<date or DATE TBD\>\]\` in the relevant configuration/gate record. No unresolved value may be silently defaulted in code. All technical defaults introduced in v1.1 that are not stated in the HLD—such as OTP TTL/cooldown/attempt count, cooling-off windows, token refresh max age, Meilisearch restore SLA, idempotency retention and worker concurrency—are tagged \[ASSUMPTION — requires confirmation\] and must be validated by the named role before production. The architecture owner can approve technical policy after evidence; Legal/Tax/Privacy must approve regulated values for the actual entity and funds flow.

The P-01..P-11 descriptions in §17.4 are an assumption-based mapping to v1.0 §17.2. The authoritative Table C was not included in the provided materials; once supplied, reconcile gate IDs and prerequisites without removing any v1.1 gate.

No unresolved decision may be promoted to READY based only on code completion. The gate requires an accountable owner, due date, evidence, independent reviewer where applicable and explicit blocking scope.

# Appendix A. Key entity and table catalogue

This appendix is the implementation checklist for database migrations. Exact columns are specified in Section 8; each module must own its DDL, migration and repository.

| **Module/schema** | **Required tables**                                                                                        |
|-------------------|------------------------------------------------------------------------------------------------------------|
| Identity          | user_profile, role_grant, session_audit, admin_identity                                                    |
| Buyer             | buyer_profile, buyer_address, buyer_business_profile                                                       |
| Seller            | seller_profile, seller_status_history, seller_offer_membership                                             |
| Compliance        | verification_case, verification_document, compliance_rule_version, compliance_decision                     |
| Catalogue         | platform_product, sku, category, supplier_offer, product_media                                             |
| Pricing           | price_version, tax_rule_version, quote_calculation_snapshot                                                |
| Inventory         | inventory_position, inventory_reservation, inventory_movement, inventory_state_history                     |
| Checkout          | cart, cart_item, checkout_quote, quote_line                                                                |
| Orders            | buyer_order, order_item, order_state_history                                                               |
| Procurement       | supplier_purchase_order, procurement_line, supplier_acknowledgement                                        |
| Payments          | payment_intent, payment_attempt, payment_webhook_inbox, payment_state_history, refund_case, refund_attempt |
| Finance           | ledger_account, ledger_journal, ledger_entry, ledger_period, reconciliation_run, reconciliation_break      |
| Payouts           | supplier_payable, payable_rule_version, supplier_beneficiary, supplier_payout, payout_state_history        |
| Logistics         | shipment, tracking_event, obd_record, delivery_evidence_ref                                                |
| Cases             | complaint_case, case_evidence, exchange_order, case_decision                                               |
| Calls             | call_request, call_session, call_participant, call_event                                                   |
| Notifications     | notification_intent, notification_delivery_attempt, template_version, user_preference                      |
| Search            | search_projection, search_sync_job, search_query_log, vocabulary_concept, vocabulary_term                  |
| Audit             | audit_event, audit_manifest, security_event                                                                |
| Platform          | outbox_event, idempotency_record, operation_job, feature_flag                                              |
| Analytics         | metric_definition, metric_read_model, dashboard_snapshot                                                   |

## A.1 v1.1 additional entity inventory

| **Module/schema**        | **Additional or expanded entities**                                                                                                                   |
|--------------------------|-------------------------------------------------------------------------------------------------------------------------------------------------------|
| identity                 | otp_challenge, device_registration, consent_event, deletion_request, account_recovery_case, refresh_session_family                                    |
| platform                 | idempotency_record expanded with request_hash, processing_state, response_reference, expiry and tenant scope                                          |
| payouts                  | beneficiary_version, beneficiary_change_request, payout_hold, payout_approval_evidence, encrypted_data_key metadata                                   |
| payments                 | refund_case, refund_attempt, refundable_balance/lock record, payment_capture_attempt, payment_void_attempt                                            |
| pricing / finance        | hsn_sac_mapping_version, tax_rule_version, place_of_supply_rule_version, invoice_series, invoice_document, einvoice_submission, tax_collection_config |
| audit                    | audit_event extended with purposeCode, before/after refs, disclosed field names, IP hash, device ref, correlationId, traceId and hash chain           |
| platform / notifications | privacy_job, deletion_manifest, consent projection, SMS DLT PE/header/template configuration metadata                                                 |

These are logical entity names; physical table ownership must follow the schema ownership rules in §5.2 and §8.2. Any new schema owner or cross-schema movement requires an ADR.

# Appendix B. API endpoint checklist

The following are implementation groups; every endpoint must be expanded in OpenAPI with request/response schema, authentication, authorization policy, idempotency, errors, rate limit and audit classification.

| **Area**         | **Endpoint group**                                                                                  |
|------------------|-----------------------------------------------------------------------------------------------------|
| Identity         | register, OTP request/verify, refresh, logout, active-role, me, app-config                          |
| Buyer            | profile read/update, address list/create/update/delete, business/compliance details                 |
| Seller           | profile, onboarding submit/status, bank-change request, own products/offers, stock adjustments, POs |
| Public catalogue | categories, products list/detail, search/suggest                                                    |
| Checkout         | cart read/update/remove, quote create/read, order create/read/list                                  |
| Payment          | payment intent, verify checkout, status read, payment webhook                                       |
| Procurement      | PO accept/reject/packing/dispatch-ready                                                             |
| Logistics        | shipments list/tracking, carrier webhook, OBD evidence processing                                   |
| Calls            | request, read, slot proposal, confirmation, session start/end, join token, Agora webhook            |
| Cases/refunds    | complaint create, Admin decision, refund create/approve/status                                      |
| Payout           | payable list, payout proposal/approval/status, payout webhook                                       |
| Uploads          | upload session, completion, status, document review access                                          |
| Admin            | seller/product moderation, audit search, exports/operation jobs, feature flag governance            |

## B.1 v1.1 endpoint additions

| **Method / path**                                        | **Role**                                | **Idempotency / security**                                         | **Purpose**                                   |
|----------------------------------------------------------|-----------------------------------------|--------------------------------------------------------------------|-----------------------------------------------|
| POST /api/v1/auth/otp/request                            | Public, throttled                       | Idempotency-Key; generic response; challenge/device/phone velocity | Create purpose-bound OTP challenge            |
| POST /api/v1/auth/otp/verify                             | Public, challenge-bound                 | One-time challengeToken + antiReplayToken; attempt cap             | Consume OTP challenge and establish session   |
| POST /api/v1/me/deletion-requests                        | Authenticated user + recent re-auth     | Idempotency-Key; recent step-up                                    | Request account erasure workflow              |
| GET /api/v1/me/deletion-requests/{requestId}             | Request owner / Privacy Officer         | Resource ownership / purpose                                       | Read privacy request status                   |
| POST /api/v1/me/consent-withdrawals                      | Authenticated user                      | Idempotency-Key; purpose enum validation                           | Withdraw optional purpose consent             |
| POST /api/v1/auth/recovery/start                         | Public, throttled                       | Idempotency-Key; anti-enumeration                                  | Start passwordless account recovery           |
| POST /api/v1/auth/recovery/verify                        | Challenge-bound                         | Single-use nonce, device/risk checks                               | Complete account recovery and revoke sessions |
| POST /api/v1/admin/privacy-requests/{requestId}/decision | Privacy Officer + step-up               | Idempotency-Key + If-Match + audit                                 | Approve/reject/defer with legal hold          |
| POST /api/v1/admin/beneficiary-changes/{id}/verify       | Payout Operations                       | Idempotency-Key + assigned case                                    | Record independent beneficiary verification   |
| POST /api/v1/admin/beneficiary-changes/{id}/approve      | Finance Checker                         | Idempotency-Key + maker != checker + step-up                       | Approve new beneficiary activation            |
| POST /api/v1/admin/beneficiary-changes/{id}/release-hold | Finance Checker                         | Idempotency-Key + hold expiry + If-Match                           | Release qualified cooling-off hold            |
| GET /api/v1/admin/production-gates                       | Authorized Platform/Security/Operations | Permissioned read                                                  | Read gate status and evidence refs            |

The full OpenAPI file must include all request/response schemas, error responses, idempotency, rate-limit headers, audit classification, auth scopes and examples. The endpoint list is not a substitute for the executable OpenAPI artifact.

# Appendix C. Event catalogue

Canonical event names: `seller.verification_approved`, `seller.status_changed`, `catalogue.product_published`, `catalogue.product_unpublished`, `catalogue.search_terms_changed`, `pricing.price_version_published`, `inventory.reservation_created`, `inventory.reservation_released`, `order.created`, `seller_po.created`, `order.confirmed`, `payment.captured`, `payment.failed`, `payment.refund_processed`, `shipment.created`, `shipment.tracking_updated`, `obd.accepted`, `obd.refused`, `call.session_scheduled`, `payable.eligible`, `payout.submitted`, `payout.processed`, `search.task_succeeded`, `notification.delivery_failed`. `seller_po.created` is emitted when PO records are persisted in `CREATED` and does not notify Sellers. Seller notification occurs only after verified capture through `order.confirmed` / `payment.captured`. `procurement.po_created` is a withdrawn alias of `seller_po.created`.

All messages include eventId, eventType, schemaVersion, occurredAt, recordedAt, aggregateType, aggregateId, aggregateVersion, correlationId, causationId, optional tenantId, actorRef, producer, payload and payloadHash. Consumers are idempotent and version-aware.

## C.1 v1.1 event payload catalogue

| **Event type**                                                          | **Schema version** | **Required payload fields (in addition to common envelope)**                                           |
|-------------------------------------------------------------------------|--------------------|--------------------------------------------------------------------------------------------------------|
| consent.granted / consent.withdrawn                                     | 1                  | consentId, subjectRef, purposeCode, state, termsVersion, privacyNoticeVersion, capturedAt, evidenceRef |
| privacy.deletion_requested / completed                                  | 1                  | requestId, subjectRef, workflowState, legalHoldState, jobId, resultManifestRef                         |
| seller.suspended / seller.blocked                                       | 1                  | sellerId, priorStatus, newStatus, reasonCode, effectiveAt, aggregateVersion                            |
| refund.requested / approved / submitted / processed / failed            | 1                  | refundCaseId, refundAttemptId, paymentId, amountMinor, currencyCode, reasonCode, sourceCaseId, status  |
| payment.capture_requested / captured / capture_unknown / capture_failed | 1                  | paymentId, attemptId, providerOrderRef, amountMinor, currencyCode, evidenceRef, state                  |
| payment.void_requested / voided / void_unknown                          | 1                  | paymentId, attemptId, providerPaymentRef, amountMinor, currencyCode, evidenceRef, state                |
| tax.rule_version_published                                              | 1                  | ruleVersion, classificationVersion, jurisdictionVersion, effectiveAt, approvedByRef                    |
| tax.invoice.issued / einvoice.registered / failed                       | 1                  | invoiceRef, orderRef, legalEntityRef, ruleVersion, IRN ref where present, state                        |
| beneficiary.change.requested / verified / activated                     | 1                  | sellerId, beneficiaryVersionId, holdId, verificationRef, approverRef, effectiveAt                      |
| bank_data.decrypt_authorized                                            | 1                  | payoutId, beneficiaryVersionId, workerPrincipal, reasonCode, approverRefs, correlationId               |

Every event is JSON Schema-controlled and compatible within its declared major schema. PII and bank plaintext are never included. Consumers are registered with owner, retry policy, DLQ, idempotency key and aggregate-version guard in source control.

# Appendix D. Reference material and traceability

## D.1 Parent HLD traceability

This LLD is based on `B2B-WM-HLD-001 v1.0` (45 pages, dated 20 December 2026). Key source sections:

| **HLD section/pages**                                                                | **LLD coverage**                  |
|--------------------------------------------------------------------------------------|-----------------------------------|
| Executive summary and architecture, pp. 2-8                                          | Sections 1-2, 5, 7                |
| User experiences/onboarding, pp. 10-11                                               | Sections 2-4                      |
| Core workflows, pp. 12-14                                                            | Sections 10-11                    |
| Payment and payout, pp. 14-19                                                        | Sections 10-12                    |
| Calls/search, pp. 20-21                                                              | Sections 10-12                    |
| API standards/catalogue, pp. 21-28                                                   | Section 9 and Appendix B          |
| Database, pp. 29-32                                                                  | Section 8 and Appendices A/C      |
| Security, pp. 33-35                                                                  | Section 13                        |
| NFR, operations, CI/CD, tests, pp. 36-39                                             | Sections 14-16                    |
| Go-live prerequisites, state models, config and required LLD deliverables, pp. 40-45 | Sections 11, 17-18 and appendices |

## D.2 Market UX reference — not a design authority

1.  Blinkit Terms and Conditions, last updated February 2026: https://blinkit.com/terms  
    Public user registration/order and delivery-contact context. Its terms describe a consumer platform and exclude B2B wholesale users; use only as a UX reference.
2.  Blinkit Privacy Policy: https://blinkit.com/privacy/  
    Public disclosure of categories of information collected and purposes; do not interpret this as a minimum-data recommendation for our product.
3.  Blinkit Seller Hub: https://seller.blinkit.com/  
    Public Seller onboarding overview and business/tax/bank/document examples. It does not disclose internal Admin portal screens or access permissions.

Market UX reference — not a design authority. Public market references are retained only to understand visible registration and progressive-profiling patterns. They do not define our B2B rules, internal architecture, data model or Admin screens; no private competitor implementation is assumed.

## D.3 Technical/security references specified by HLD

- Razorpay Orders API: https://razorpay.com/docs/payments/orders
- Razorpay Webhooks: https://razorpay.com/docs/webhooks
- RazorpayX Payouts: https://razorpay.com/docs/api/x/payouts
- AWS API Gateway private integration: https://docs.aws.amazon.com/apigateway/latest/developerguide/private-integration.html
- AWS Cognito authorizer: https://docs.aws.amazon.com/apigateway/latest/developerguide/apigateway-integrate-with-cognito.html
- RDS Proxy: https://docs.aws.amazon.com/AmazonRDS/latest/UserGuide/rds-proxy.howitworks.html
- SQS Standard queues: https://docs.aws.amazon.com/AWSSimpleQueueService/latest/SQSDeveloperGuide/standard-queues.html
- Meilisearch security: https://www.meilisearch.com/docs/capabilities/security/overview
- Agora token authentication: https://docs.agora.io/en/introduction/security-privacy
- OWASP ASVS: https://owasp.org/www-project-application-security-verification-standard/
- OWASP MASVS: https://mas.owasp.org/MASVS/
- PCI SSC document library: https://www.pcisecuritystandards.org/document_library/

Before implementation, pin exact SDK/API versions and verify provider event names, idempotency semantics and account-specific capabilities. Regulatory/legal interpretations must be confirmed by the responsible qualified parties for the actual legal entity and funds flow.

### D.3.1 Regulatory and provider references — verify at implementation

> • TRAI, Advice to Senders / Principal Entity registration, headers, content templates and consent templates: https://www.trai.gov.in/advice-to-senders (accessed 20-Dec-2026). Applies as a process reference; Legal/Telecom Compliance must confirm applicability to the sender, traffic category and provider contract.
>
> • TRAI, TCCCPR amendments / official regulatory publications: https://www.trai.gov.in/ (latest applicable directions must be verified by Telecom Compliance).
>
> • MeitY, Digital Personal Data Protection Rules, 2025, Gazette publication 13-Nov-2025: https://www.meity.gov.in/static/uploads/2025/11/53450e6e5dc0bfa85ebd78686cadad39.pdf. Commencement and applicability must be checked by Legal Counsel; this LLD does not interpret them.
>
> • GSTN Invoice Registration Portal, e-invoice mandate: https://einvoice6.gst.gov.in/content/einvoice-mandate/ (verify currently effective notification, entity class, turnover threshold and exclusions with Indirect Tax Counsel).
>
> • CBIC, CGST Act / sectoral FAQs including e-commerce operator and TCS materials: https://cbic-gst.gov.in/hindi/sectoral-faq.html (current statutory applicability and rates must be confirmed for actual funds flow).
>
> • GST Council, FAQs on electronic commerce and TCS: https://www.gstcouncil.gov.in/ (use only as reference; obtain current legal/tax advice and notifications).

# Remaining Open Decisions

The following decisions remain open and are tracked rather than silently assumed. The production gate register in §17.4 is authoritative for blocking status and evidence.

| **Item**                                | **Question**                                                                                                                                                                                           | **Owner**                                                            | **Due**                                       | **Blocking? (Y/N)**                                        |
|-----------------------------------------|--------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------|----------------------------------------------------------------------|-----------------------------------------------|------------------------------------------------------------|
| Authoritative P-01..P-11 definitions    | Can the omitted Table C be provided so the provisional P-01..P-11 cross-walk can be reconciled without changing gate controls?                                                                         | Architecture Owner / Document Owner                                  | \[DATE TBD — escalate to Architecture Owner\] | Y for final gate-ID traceability                           |
| P-01 legal funds-flow model             | Which legal entity is seller-of-record/principal and what signed contracts govern Buyer collection, procurement, invoicing and Seller payout?                                                          | Legal Counsel + Business Owner                                       | \[DATE TBD — escalate to COO\]                | Y                                                          |
| P-02 tax master / ECO TCS               | What approved HSN/SAC, rate, place-of-supply, inclusive/exclusive, invoice/credit note, IRN and GST-TCS configuration applies?                                                                         | Indirect Tax Counsel + Finance Controller                            | \[DATE TBD — escalate to CFO\]                | Y                                                          |
| P-03 Razorpay PG live account           | Are live merchant credentials, payment methods, limits, webhook endpoints and capture/settlement tests approved?                                                                                       | Payment Operations + Provider Owner                                  | \[DATE TBD — escalate to CTO\]                | Y for live collections                                     |
| P-04 RazorpayX live payout account      | Are payout account, source account, allowed modes, egress IP allow-list, funding, idempotency and reconciliation approved?                                                                             | Finance Operations + Provider Owner                                  | \[DATE TBD — escalate to CFO\]                | Y for supplier payouts                                     |
| P-05 PCI scope                          | What PCI assessment scope applies to the actual React Native Standard Checkout SDK and live data flow?                                                                                                 | Security Officer + Acquirer/QSA                                      | \[DATE TBD — escalate to CTO\]                | Y for live card acceptance                                 |
| P-06 carrier / OBD                      | Which contracted carrier and PIN-code coverage are certified for OBD OTP, agent identity and evidence events?                                                                                          | Logistics Operations Lead                                            | \[DATE TBD — escalate to COO\]                | Y for dispatch on affected PIN codes                       |
| P-07 Agora calling                      | Are Agora App ID/certificate/region/token-auth and Admin-first session tests provisioned and approved?                                                                                                 | Realtime Product Owner + Security                                    | \[DATE TBD — escalate to CTO\]                | Y for live packaging calls                                 |
| P-08 SMS / DLT                          | Which SMS provider is contracted and what PE/header/content-template/consent evidence is registered for the sender entity?                                                                             | Procurement + Telecom Compliance + Legal Entity Authorised Signatory | \[DATE TBD — escalate to COO\]                | Y for live OTP/SMS                                         |
| P-09 privacy / retention / DSAR         | What purposes, notices, retention periods, legal holds, grievance path and erasure response SLAs are approved?                                                                                         | Privacy Officer + Legal Counsel                                      | \[DATE TBD — escalate to COO\]                | Y for destructive deletion and production privacy sign-off |
| P-10 security / pen test                | Have independent penetration testing, Critical/High remediation, key review and RLS tenant isolation evidence been accepted?                                                                           | Security Officer                                                     | \[DATE TBD — escalate to CTO\]                | Y for production launch                                    |
| P-11 operations / DR                    | Are named on-call contacts, reconciliation, DLQ, incident and data restore runbooks rehearsed against RPO/RTO?                                                                                         | DevOps/SRE Lead + DBA + Finance Operations                           | \[DATE TBD — escalate to CTO\]                | Y for production launch                                    |
| P-12 KMS key custodian / payout decrypt | Who are primary/secondary key custodians and have rotation, recovery, approved decrypt path and two-person break-glass been tested?                                                                    | Cloud/Platform Security + Finance Checker                            | \[DATE TBD — escalate to CTO\]                | Y for live payouts                                         |
| P-13 refund accounting                  | Are refund adapter sandbox, concurrent over-refund tests, approved journal mappings and credit-note workflow complete?                                                                                 | Payment Operations + Finance Controller + Tax Counsel                | \[DATE TBD — escalate to CFO\]                | Y for live refunds                                         |
| P-14 tax engine sign-off                | Are versioned HSN/POS/rate/invoice/IRP/TCS configuration and effective dates approved by Tax Owner?                                                                                                    | Indirect Tax Counsel + Finance Controller                            | \[DATE TBD — escalate to CFO\]                | Y for tax finalization / invoicing                         |
| P-15 Meilisearch restore SLA            | Has the proposed four-hour single-node rebuild been demonstrated and have staleness alerts been exercised?                                                                                             | Search/Platform Operations Lead                                      | \[DATE TBD — escalate to CTO\]                | N for core checkout; Y for search SLO                      |
| P-16 Cognito / phone takeover controls  | Have token lifetimes, refresh rotation, device binding, SIM-swap/recycled-number risk signal and recovery flow been tested?                                                                            | Identity Product Owner + Security Officer                            | \[DATE TBD — escalate to CTO\]                | Y for production authentication                            |
| P-17 RLS runtime integration            | Have API, Admin, worker, pooled connections, exports, cache and cursor cross-tenant negative tests passed?                                                                                             | DBA + Security Officer                                               | \[DATE TBD — escalate to CTO\]                | Y for any Seller data access                               |
| P-18 OpenAPI artifact                   | Is the complete OpenAPI 3.x source for every §9 route generated, reviewed, schema-validated and enforced by CI compatibility checks?                                                                   | Backend/API Lead                                                     | \[DATE TBD — escalate to CTO\]                | Y for API implementation merge                             |
| P-19 event schema registry              | Are every producer/consumer JSON Schemas, compatibility checks, queue subscriptions and contract tests committed and green?                                                                            | Backend Integration Lead                                             | \[DATE TBD — escalate to CTO\]                | Y for event-consuming worker release                       |
| DEC-01 legal operating model            | Which legal model, contracting party, Seller-of-record, invoice issuer, tax responsibility and funds-flow contract is approved?                                                                        | Legal Counsel + Business Owner + Finance + Tax                       | \[DATE TBD\]                                  | Y                                                          |
| DEC-02 provider rails                   | Are Razorpay PG collections and RazorpayX payouts approved and tested for the exact live account, webhook, refund, idempotency, payout and reconciliation features? (Razorpay Route remains excluded.) | Payment Operations + Finance + Provider Owner                        | \[DATE TBD\]                                  | Y                                                          |
| DEC-03 ₹15 lakh cap                     | Does the payment provider confirm the INR 15,00,000 final payable limit at parent-order scope, inclusive of applicable taxes, delivery and fees after discounts?                                       | Finance Controller + Product Owner + Razorpay Provider Owner         | \[DATE TBD\]                                  | Y                                                          |
| Pricing and accounting approval         | Are markup scope/type/rounding, discount funding, ledger accounts, refund allocation, payout eligibility and margin recognition approved?                                                              | Finance Controller + Tax Counsel + Product Owner                     | \[DATE TBD\]                                  | Y                                                          |
| Replacement/OBD policy                  | Are reason codes, complaint window, freight responsibility, reverse pickup, refusal handling, carrier OBD coverage and evidence contract signed?                                                       | Business Owner + Logistics + Legal + Carrier Provider                | \[DATE TBD\]                                  | Y                                                          |

No pending row is considered resolved until the accountable owner supplies the decision or evidence and an authorized reviewer changes its status in §17.4. All assumptions introduced by v1.1 remain labelled \[ASSUMPTION — requires confirmation\].

End of v1.1 baseline source content; v1.2 engineering closure follows.

# 19. Engineering gap closure and implementation contracts

> Status semantics: DESIGN-DEFINED means the implementation contract is specified here; PENDING means a real-world decision, legal interpretation, provider capability or named approval is not evidenced. A PENDING item remains a production blocker even if code and automated tests exist. This section is an authoritative refinement of §§8-17. It does not change the HLD architecture, and it does not approve any legal, tax, accounting or provider proposition.

Normative language: MUST / MUST NOT are release requirements. SHOULD identifies a recommended control that may be changed only by a documented ADR and risk owner. Values explicitly marked \[ASSUMPTION\] are not safe production defaults.

## 19.1 Financial Operating Model Decision Gate

The platform MUST NOT encode or activate a principal/reseller or marketplace-agent model by implication. The actual contracting party, seller-of-record, invoice issuer, GST treatment, collection authority, refund liability and funds-flow owner must be established in signed decision records before financial production activation.

DEC-01 — Seller-of-record, legal model and funds flow. Legal Counsel and the Business Owner must decide marketplace/agent versus reseller/principal; identify the contracting party for Buyer and Seller; determine who issues the Buyer tax invoice and any Seller-facing procurement document; identify who bears title, delivery risk, returns, refund and chargeback obligations; and approve the exact collection, settlement and payout flow. Tax Counsel and Finance must map the decision to invoicing, credit notes, GST/TCS and accounting recognition. No code may infer this from a screen label or bank-account destination.

DEC-02 — Provider rails and payout control. Launch baseline is Razorpay Payment Gateway (PG) for Buyer collection plus RazorpayX Payouts for separately approved Seller disbursement. Razorpay Route is explicitly OUT OF LAUNCH SCOPE and MUST NOT be implemented as an implicit split-settlement dependency. Finance Maker/Checker approval is required before payout submission. Account-specific PG capture/refund/settlement features, RazorpayX payout modes, limits, idempotency behaviour, webhook/fetch semantics and reconciliation files must be confirmed by the provider and tested in sandbox/live-certification environments.

DEC-03 — ₹15 lakh parent-order cap. The proposed rule is a maximum final Buyer payable of INR 15,00,000 (150,000,000 paise) per parent Buyer order, after discounts and inclusive of applicable tax, delivery charge and platform fees. It applies to the parent payment amount, not independently to each Seller PO. Engineering must also enforce provider-specific per-transaction, per-method, per-account and settlement constraints. The cap remains PENDING until Legal, Finance and the payment provider confirm the definition and provider acceptance in writing.

Production enablement rule: no checkout, ledger posting, invoice generation, payout execution or platform-margin recognition code may be production-enabled until DEC-01, DEC-02 and DEC-03 are signed by Legal, Finance and the relevant provider. Development, mocks and sandbox tests may proceed behind disabled production feature flags. A pending decision must fail closed; a hardcoded financial assumption is a P0 blocker.

Required explicit accounting/product invariant: “Admin margin is a platform ledger/revenue concept, not a per-order direct transfer to an Admin bank account.” Margin is allocated in the platform subledger and is settled/recognized according to the approved legal and Finance model. It MUST NOT be routed as an ad hoc transfer into an Admin employee or operator bank account.

| **Decision**                                                                          | **Owner(s)**                                                              | **Status**                                                | **Evidence link**                                             | **Approval date** | **Blocking impact**                                                                            |
|---------------------------------------------------------------------------------------|---------------------------------------------------------------------------|-----------------------------------------------------------|---------------------------------------------------------------|-------------------|------------------------------------------------------------------------------------------------|
| DEC-01 seller-of-record / principal-agent / invoices / contracting party / funds flow | Legal Counsel; Business Owner; Tax Counsel; Finance Controller            | PENDING — signed legal and tax determination not supplied | \[LEGAL DECISION RECORD URL — PENDING\]                       | \[DATE TBD\]      | Blocks production checkout, invoice, tax, ledger recognition, margin and funds movement        |
| DEC-02 Razorpay PG collection + RazorpayX payout control; Route excluded              | Payment Operations; Finance Controller; Provider Owner; Legal Counsel     | DESIGN SELECTED; provider/account approval PENDING        | \[PROVIDER CAPABILITY MATRIX + SANDBOX EVIDENCE — PENDING\]   | \[DATE TBD\]      | Blocks live collections, refunds and supplier payouts; Route remains excluded                  |
| DEC-03 INR 15,00,000 inclusive parent-order cap and provider support                  | Finance Controller; Product Owner; Razorpay Provider Owner; Legal Counsel | PROPOSED BASELINE; provider confirmation PENDING          | \[SIGNED CAP POLICY + PROVIDER LIMIT CONFIRMATION — PENDING\] | \[DATE TBD\]      | Blocks production quote acceptance, order creation and payment capture above unverified limits |

The decision register MUST store decision_id, version, decision text, alternatives rejected, approvers and authority, owner, state, effective_from, evidence URI/hash, provider account/environment, signed_at, approval date and blocking feature flags. Evidence links must be access-controlled and immutable; a Slack/WhatsApp message without an identified approver and retained evidence is not a signed decision.

## 19.2 Pricing, Admin Markup and Platform Margin Engine

Pricing is a server-owned domain service. The client submits SKU/offer references, quantities, destination/address reference and eligible discount references only. It MUST NOT submit or control authoritative unit price, markup, tax, delivery charge, fee, discount amount, seller payable or order total.

| **Canonical field (minor units unless stated)** | **Meaning / source of truth**                                                                                                      | **Snapshot requirement**                                  |
|-------------------------------------------------|------------------------------------------------------------------------------------------------------------------------------------|-----------------------------------------------------------|
| seller_list_price                               | Seller-entered approved wholesale list price for a specific offer/version.                                                         | Seller offer version and currency                         |
| admin_markup                                    | Approved platform markup applied to seller_list_price; represented as fixed paise or a rational percentage/basis-point rule.       | Markup rule ID, version and calculated amount             |
| buyer_item_price_before_tax                     | Seller list price plus applied Admin markup for the item, before tax.                                                              | Unit and extended line amounts                            |
| tax                                             | Tax components calculated using approved tax classification, place-of-supply and invoice model.                                    | Rule/version, taxable base, rate, component and rounding  |
| delivery_charge                                 | Delivery/freight charge from approved carrier/contract rule.                                                                       | Carrier/rate card/version and allocation                  |
| platform_fee                                    | Separately disclosed platform fee, only if approved. Must not be silently conflated with markup.                                   | Fee rule/version and tax treatment                        |
| discount                                        | Buyer discount with explicit funding party: Seller-funded, platform-funded or third-party-funded.                                  | Coupon/promotion version and allocation by line/component |
| buyer_final_payable                             | Final parent-order amount: merchandise after applied discount + tax + delivery + platform fee, using approved component ordering.  | Immutable parent and seller-PO allocation snapshot        |
| seller_payable_base                             | Seller-specific amount owed before approved adjustments/holds, based on Seller list price and approved discount/return allocation. | Per Seller PO and line; not buyer-facing total            |
| platform_margin                                 | Markup plus approved platform fees less platform-funded discount/approved reversals, excluding tax and delivery payable.           | Per order/line and platform ledger journal reference      |

Baseline example (no tax, delivery, fee or discount): seller_list_price = ₹100; admin_markup = ₹5; buyer_item_price_before_tax = ₹105; buyer_final_payable = ₹105; seller_payable_base = ₹100; platform_margin = ₹5. The Seller dashboard MUST show ₹100 as the Seller item earnings/payable basis, never ₹105. The Admin Finance view shows ₹105 Buyer collection, ₹100 Seller payable and ₹5 platform margin as separate measures. GMV is not platform margin.

Calculation rules: (1) Calculate using integer minor units or decimal-safe/rational arithmetic; never IEEE floating point. (2) Convert percentage rules into basis points or a decimal-safe numerator/denominator. (3) Apply a versioned rounding mode and allocation rule; Finance must approve the rounding mode, tax rounding and residual distribution before live checkout. (4) The rule set is effective-dated in UTC with inclusive \`effective_from\` and exclusive \`effective_to\`; overlapping active rules at the same scope are rejected unless explicit priority is configured. (5) Every quote and order stores rule ID/version, input values, result values, currency, rounding mode, tax rule version and calculator version.

Rule scope may be global, category, Seller or listing. Rule type may be percentage, fixed or hybrid ONLY when that type is approved. A proposed non-stacking precedence is listing \> Seller \> category \> global; an overlap must resolve to exactly one approved rule unless an approved hybrid explicitly defines stacking. This precedence is a proposed configuration default, not an implicit launch approval. Changes require an Admin maker/checker workflow, reason, effective date, preview simulation and immutable audit record.

Seller controls seller_list_price and offer-level constraints subject to moderation; Seller MUST NOT set Buyer price or override Admin markup. Buyer sees the approved buyer item price and a transparent checkout breakdown (tax, delivery, platform fee and discounts as applicable). Seller sees seller_list_price, Seller-funded discount/adjustment and seller payable—not Admin markup, other Sellers’ prices or platform margin. Finance/Admin sees component-level prices subject to permission.

Historical order economics are immutable. A later rule update affects only quotes recalculated after its effective time. A quote retains its original price/rule snapshot until expiry; an expired quote must be rebuilt. No migration, support tool or Admin screen may retroactively rewrite a confirmed order’s price, tax or margin. Corrective action uses a linked adjustment/refund journal and a new audit event.

Margin definition MUST avoid double counting: platform_margin = applied markup + approved platform fee - platform-funded discount - approved platform-funded refund/adjustment. Seller-funded discounts reduce seller payable under the approved policy; tax is tax payable, delivery is delivery payable, and gateway fees are separately recorded costs. Any commission distinct from markup is disabled unless separately approved and added as an explicit, versioned component.

## 19.3 Money, Ledger and Accounting Event Model

All money is INR integer paise (\`BIGINT\`) for launch; currency code is \`INR\`. Do not use floating point. External decimal payloads are parsed with decimal-safe arithmetic and validated against precision/scale before conversion. The amount, currency, source amount and provider amount must reconcile exactly, including explicit rounding adjustments. A journal is balanced independently per currency.

| **Account group / example accounts**              | **Normal class**                        | **Use**                                                                                                    |
|---------------------------------------------------|-----------------------------------------|------------------------------------------------------------------------------------------------------------|
| PG_PROVIDER_CLEARING / RAZORPAY_RECEIVABLE        | Asset / clearing                        | Captured Buyer funds due from PG before bank settlement                                                    |
| BANK_SETTLEMENT                                   | Asset / bank                            | Actual bank credits/debits matched to provider settlement statement                                        |
| BUYER_RECEIVABLE / ORDER_COLLECTION_CONTROL       | Control / clearing                      | Buyer obligation and allocation of captured order funds                                                    |
| SELLER_PAYABLE                                    | Liability                               | Amounts owed to Sellers; never platform revenue                                                            |
| PLATFORM_MARGIN_CONTROL / PLATFORM_MARGIN_REVENUE | Control then revenue only when approved | Platform margin allocation; revenue recognition timing/classification requires DEC-01 and Finance approval |
| TAX_PAYABLE                                       | Liability                               | GST/tax component by tax type and jurisdiction                                                             |
| DELIVERY_PAYABLE                                  | Liability                               | Carrier/fulfilment amounts owed or held                                                                    |
| PLATFORM_FEE_CONTROL                              | Control / revenue only when approved    | Separately disclosed platform fee; separate from markup                                                    |
| REFUND_CLEARING / REFUND_PAYABLE                  | Clearing / liability                    | Refund obligations and provider refund processing                                                          |
| CHARGEBACK_RECEIVABLE / CHARGEBACK_LOSS           | Asset / expense                         | Disputed payment and final chargeback outcome                                                              |
| PAYOUT_CLEARING                                   | Clearing                                | Seller payable transferred to payout-in-flight and matched to bank debit                                   |
| GATEWAY_FEE_EXPENSE / DISCOUNT_EXPENSE            | Expense                                 | Provider charges and platform-funded promotions                                                            |

Seller payable is a liability, not platform revenue. Tax, delivery and fees are separate ledger components. Platform margin is first credited to a platform ledger control/account; whether and when it is recognized as accounting revenue is gated by DEC-01 and Finance. It is never a per-order direct transfer to an Admin bank account.

Journal schema: journal_id, journal_type, source_event_id, source_aggregate_type/id/version, order_id, seller_po_id (nullable), payment_id (nullable), refund_id (nullable), payout_id (nullable), account_id, debit_minor, credit_minor, currency_code, effective_at, posted_at, accounting_period, rule_version_refs, correlation_id, causation_id, idempotency_key, actor_ref, metadata_ref and posting_status. Journal header stores \`DRAFT \| POSTED \| REVERSED\`; posted lines are append-only. Corrections use reversal/adjustment journals linked to the original journal; never UPDATE/DELETE posted entries.

Posting service requirements: build a journal draft from a domain event; lock source financial aggregate and journal key; enforce one posted journal per unique source event + journal purpose; validate exactly one of debit/credit per line; validate positive amounts; validate debits = credits per currency; validate account period is open; write header and all entries and mark POSTED in one database transaction. A deferred trigger or posting procedure may provide defense in depth. Runtime DB role cannot modify posted entries.

Illustrative subledger allocation for the ₹105 example (tax/fees/delivery omitted): on verified capture, Dr PG Provider Clearing ₹105 / Cr Order Collection Control ₹105. Allocate the collection: Dr Order Collection Control ₹105 / Cr Seller Payable ₹100 / Cr Platform Margin Control ₹5. This is a balanced internal allocation illustration, not a legal conclusion about principal/agent revenue recognition. Actual tax, invoice and revenue mapping MUST be selected only after DEC-01/DEC-02 and Finance approval.

Journal event catalogue MUST cover payment initiated, captured, failed, unknown and reconciled; order confirmed; Seller PO created; OBD accepted; refund proposed, approved, submitted, processed, failed and reversed; payout proposed, approved, submitted, paid, failed and reversed; beneficiary-change hold/release; chargeback opened/won/lost; provider settlement; bank match; gateway fee; tax invoice/credit note; discount allocation; and reconciliation adjustment. Each event includes source identity, amount/currency, component allocations, rule versions, evidence reference, correlation/causation IDs and actor/service principal.

Full refund example: refund of ₹105 reverses the original allocation by debiting Seller Payable ₹100 and Platform Margin Control ₹5 and crediting Refund Clearing/Payable ₹105, followed by provider refund settlement entries when the provider confirms the funds movement. If tax, delivery, fees or discounts were part of the original order, they must be reversed using the policy and exact original component snapshot. A refund journal MUST reference the original capture and original posted journal.

Every captured payment MUST produce a balanced journal allocation exactly once. Unknown capture state is not a failed payment and must not release inventory or permit a second capture. Finance reconciliation must tie the internal ledger to Razorpay payment/capture, provider settlement, bank statement, RazorpayX payout and bank debit, refund and chargeback records.

## 19.4 State Machines and Transition Matrix

All state changes go through a domain command/transition service. Direct column mutation is prohibited. Each transition records prior state, next state, aggregate version, actor/principal, reason code, timestamp, evidence references, idempotency key, correlation ID and resulting outbox event. A transition is accepted only when the guard and required evidence are satisfied.

| **Aggregate**                | **Core states / allowed path (summary)**                                                                                                                                                | **Actor and guards / evidence**                                                                                                                                                                                           | **Terminal and reversal rules**                                                                                                                          |
|------------------------------|-----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------|---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------|----------------------------------------------------------------------------------------------------------------------------------------------------------|
| Parent order                 | CREATED → PAYMENT_PENDING → CONFIRMED → PROCUREMENT_IN_PROGRESS → FULFILMENT_IN_PROGRESS → PARTIALLY_SHIPPED → DELIVERED_PENDING_ACCEPTANCE → COMPLETED; exceptions: PAYMENT_UNKNOWN, CANCEL_REQUESTED, CANCELLED, DELIVERY_EXCEPTION, EXCEPTION, REFUND_PENDING → REFUNDED | Buyer creates command; backend validates unexpired quote, cap, stock reservation, captured payment and all Seller PO allocation. Quote DRAFT/QUOTED remain Checkout states. Parent state is derived from child POs/shipments where stated. | COMPLETED/CANCELLED are terminal for normal flow. Correction is a linked cancel/refund/adjustment command, not direct state rewrite.                     |
| Seller PO                    | CREATED → SENT_TO_SELLER → ACCEPTED or REJECTED → PACKING → DISPATCH_READY → DISPATCHED → FULFILLED_OBD → CLOSED; EXCEPTION/CANCELLED                                               | PO records are persisted at parent-order creation in CREATED and remain hidden from Sellers until verified capture. Seller acts only on own PO after SENT_TO_SELLER; acceptance window and inventory/order status guard; dispatch requires payment captured and shipment booking. Rejection/timeout generates governed cancellation/refund case.                   | FULFILLED_OBD/CLOSED terminal for fulfilment; later complaint/refund is separate case; no reopening by direct mutation.                                  |
| PaymentIntent                | Canonical machine is §11.9: CREATED → PROVIDER_ORDER_PENDING → PENDING → AUTHORIZED → CAPTURE_PENDING → CAPTURED; alternatives PROVIDER_ORDER_UNKNOWN, CAPTURE_UNKNOWN, CAPTURE_FAILED, VOID_PENDING → VOIDED, FAILED, EXPIRED         | Only verified provider fetch/webhook/reconciliation service can set CAPTURED; validate signature, provider account, amount, currency, order reference and provider payment ID. Client callback is advisory only.          | CAPTURED immutable as historical fact. Refund/chargeback is a separate lifecycle; failed/unknown cannot be overwritten by client.                        |
| Shipment                     | BOOKING_PENDING → BOOKED → PICKUP_PENDING → PICKED_UP → IN_TRANSIT → OUT_FOR_DELIVERY → OBD_IN_PROGRESS → DELIVERED_ACCEPTED; alternatives REFUSED, DELIVERY_FAILED, DELIVERY_EXCEPTION, RETURN_PENDING → RETURNED, RETURN_TO_ORIGIN, CANCELLED | Carrier adapter verifies signed event, shipment/AWB mapping, allowed sequence, event time and carrier status. Seller/admin cannot forge carrier milestones.                                                               | RETURNED/CANCELLED/DELIVERED_ACCEPTED terminal for that shipment attempt; create replacement shipment for a new attempt.                                 |
| OBD                          | NOT_STARTED → STARTED → OTP_VERIFIED → ACCEPTED; alternatives REFUSED, EVIDENCE_REJECTED, EXPIRED, EXCEPTION                                                                            | Signed carrier OBD event plus agent reference and OTP verification reference/outcome; bind to shipment/AWB and event sequence. No raw OTP stored.                                                                         | ACCEPTED and REFUSED are terminal for that OBD session. Redelivery/replacement creates a new session; Admin/client cannot set ACCEPTED.                  |
| Complaint / replacement case | OPEN → TRIAGED → EVIDENCE_PENDING → SELLER_RESPONSE_PENDING → DECISION_PENDING → REPLACEMENT_PENDING or REFUND_PENDING → RESOLVED → CLOSED; or REJECTED; replacement may continue REVERSE_PICKUP → REPLACEMENT_DISPATCHED | Buyer opens eligible issue; Admin Case Officer classifies reason, validates window/evidence/quantity, assigns responsibility and records decision. Maker/checker applies financial action.                                | RESOLVED/CLOSED/REJECTED terminal. Reopen only by a separately authorized appeal/reopen command with reason and evidence.                                |
| Refund                       | REQUESTED → PROPOSED → APPROVAL_PENDING → APPROVED → SUBMISSION_PENDING → SUBMITTED or SUBMISSION_UNKNOWN → PROCESSING → PROCESSED; alternatives FAILED → RETRY_REVIEW, REJECTED, REVERSED                                      | Tied to original captured payment and order line. Validate refundable balance under lock, partial quantities, funding allocation, tax/credit-note policy and maker/checker.                                               | PROCESSED immutable. Retry uses a new attempt after prior provider state is known; correction is a linked reversal/adjustment, not history overwrite.                    |
| Seller payable               | NOT_ELIGIBLE → CALCULATED → HELD or ELIGIBLE → RESERVED_FOR_PAYOUT → PARTIALLY_PAID/PAID; adjustments/holds may move ELIGIBLE back to HELD                                              | Payment captured + Seller PO/shipment/OBD acceptance evidence + no unresolved blocking case, reversal, beneficiary hold or reconciliation exception. Eligibility policy versioned by Finance.                             | PAID is a financial fact; clawback/adjustment uses a new debit/credit entry. Never set payable directly from Admin UI.                                   |
| Payout                       | DRAFT → PROPOSED → MAKER_SUBMITTED → CHECKER_APPROVED → SUBMISSION_PENDING → PROVIDER_SUBMITTED or SUBMISSION_UNKNOWN → PROCESSING → PAID; alternatives FAILED/REVERSED/CANCELLED                                          | Finance Maker prepares; different Finance Checker approves with step-up. Verified active beneficiary version, available payable, limits and idempotency required. Provider webhook/fetch and bank matching settle status. | PAID immutable. SUBMISSION_UNKNOWN blocks duplicate submission until provider fetch/reconciliation resolves. Failure/reversal creates compensating payable entries. |
| Beneficiary change           | ACTIVE(vN) → CHANGE_REQUESTED(vN+1) → PENDING_VERIFICATION → VERIFIED_PENDING_CHECKER → ACTIVE(vN+1); old version becomes SUPERSEDED; risk path CHANGE_HOLD/REJECTED                    | Seller submits masked bank change; independent verification plus separate Checker, cooling/hold policy and step-up. Version is immutable once activated.                                                                  | SUPERSEDED/REVOKED terminal for a version; never mutate the old bank record. Hold all payout attempts against unverified/new beneficiary.                |
| Seller onboarding            | DRAFT → SUBMITTED → UNDER_REVIEW → APPROVED; alternatives ACTION_REQUIRED → RESUBMITTED, REJECTED, SUSPENDED, BLOCKED, EXPIRED                                                          | Seller provides required KYC/business documents; verification staff check evidence and applicable document validity. Approval requires role permission and audit reason.                                                  | BLOCKED/REJECTED require controlled appeal/re-onboarding. SUSPENDED blocks listing/PO actions; status changes fan out to search and order policy.        |
| Listing moderation           | DRAFT → SUBMITTED → UNDER_REVIEW → APPROVED → PUBLISHED; alternatives PAUSED, REJECTED, BLOCKED, ARCHIVED                                                                               | Seller edits own draft; Catalogue Moderator approves; only eligible Seller and approved stock/listing state may be published. Every publish/unpublish creates projection event.                                           | BLOCKED/ARCHIVED not discoverable or checkout-eligible. Reinstatement requires new moderation decision.                                                  |

Transition invariants: (1) client payment callback cannot transition payment to CAPTURED; (2) Admin cannot directly overwrite captured payment, carrier delivery, OBD accepted or Seller payable; (3) no state transition without valid actor permission, current aggregate version, guard and evidence; (4) duplicate commands/provider events are idempotent and cannot create duplicate state changes; (5) late/out-of-order events are stored, evaluated against provider sequence/version and either applied, ignored as duplicate/stale or routed to a case; (6) reversal paths are compensating business events and journal entries, never destructive edits.

## 19.5 API Contracts and Idempotency Matrix

API source of truth is a versioned OpenAPI 3.x document committed with the backend. Every public route requires operationId, tags, request/response schemas, success/error status schemas, authentication, authorization scope, object-scope policy, idempotency rule, pagination, rate limit, audit class and examples. Breaking changes require \`/api/v2\` or a documented compatibility/deprecation policy; additive optional fields are preferred within \`/api/v1\`.

| **Surface**              | **Endpoint family (canonical \`/api/v1\`)**                                                                                                                                                                                                                                                                           | **Authorization / contract**                                                                                                                         |
|--------------------------|--------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------|------------------------------------------------------------------------------------------------------------------------------------------------------|
| Buyer/mobile             | POST /checkout/quotes; GET /checkout/quotes/{quoteId}; POST /orders; GET /orders; GET /orders/{orderId}; POST /orders/{orderId}/payment-intents; GET /payments/{paymentId}; POST /orders/{orderId}/complaints                                                                                                                                 | Buyer identity; order/case ownership. Create requests carry offer/SKU refs, quantity, address and quote reference only.                              |
| Seller/mobile            | GET /sellers/me/purchase-orders; GET /sellers/me/purchase-orders/{poId}; POST /sellers/me/purchase-orders/{poId}/accept; POST /sellers/me/purchase-orders/{poId}/reject; POST /sellers/me/purchase-orders/{poId}/packed; POST /sellers/me/purchase-orders/{poId}/dispatch-ready; POST /sellers/me/offers/{offerId}/stock-adjustments; POST /sellers/me/onboarding/submit                                                                                                              | Seller role plus exact seller_id scope; seller cannot read another Seller PO, Buyer payment data or platform margin. Seller PO lists return only POs in SENT_TO_SELLER or later.                                 |
| Admin web                | GET /admin/orders; POST /admin/listings/{id}/moderation-decisions; POST /admin/cases/{id}/decisions; POST /admin/refunds/{id}/proposals; POST /admin/refunds/{id}/approvals; POST /admin/payouts/proposals; POST /admin/payouts/{id}/approvals; POST /admin/markup-rules; POST /admin/beneficiary-changes/{id}/approvals | Admin permission + purpose + object scope; high-risk commands require step-up and maker/checker.                                                     |
| Finance / reconciliation | GET /admin/finance/payables; GET /admin/finance/reconciliation/breaks; POST /admin/finance/reconciliation/{id}/resolve; GET /admin/finance/ledger-journals; POST /admin/finance/payouts/{id}/submit                                                                                                                      | Dedicated Finance scopes, maker/checker, immutable adjustment reason/evidence and audit.                                                             |
| Provider webhooks        | POST /webhooks/razorpay/payments; POST /webhooks/razorpayx/payouts; POST /webhooks/carriers/{providerCode}; POST /webhooks/agora                                                                                                                                                                                                          | Provider signature verification against raw bytes, provider-account binding, durable inbox insert and unique provider event identity before 2xx ACK. No alias paths. |

Canonical request for quote/order: \`{ "items": \[{ "offerRef": "...", "skuRef": "...", "quantity": 12 }\], "addressRef": "...", "discountRef": "..." }\`. Price, tax, markup, delivery, fee, discount value and total are server-calculated. Order creation references \`quoteId\` and \`quoteVersion\`; client-supplied total or unit price is ignored/rejected. Response returns quote/order IDs, component breakdown, currency, expiry, price/tax/markup rule versions and a server-generated payment amount.

Canonical success envelope remains \`data\` plus \`meta.requestId\` and \`meta.serverTime\`. Canonical error envelope is RFC 7807 \`application/problem+json\` as specified in §9.8, including stable \`code\`, \`errorClass\`, safe \`detail\`, \`retryable\`, \`fieldErrors\`, \`requestId\`, \`correlationId\` and \`traceId\`. Use 400 for schema validation; 401 unauthenticated; 403 unauthorized; 404 for inaccessible/unknown object (avoid ID enumeration); 409 for state/quote/idempotency/version conflict; 422 for policy/business rule failure; 429 rate limit; 5xx provider/internal transient. A payment/payout timeout after provider submission is \`UNKNOWN\`/202 or 409 policy response, never a guessed failure.

Required canonical error codes include \`QUOTE.EXPIRED\`, \`QUOTE.VERSION_CHANGED\`, \`PRICING.RULE_NOT_APPROVED\`, \`ORDER.CAP_EXCEEDED\`, \`INVENTORY.INSUFFICIENT_STOCK\`, \`INVENTORY.RESERVATION_EXPIRED\`, \`PAYMENT.CAPTURE_UNKNOWN\`, \`PAYMENT.AMOUNT_MISMATCH\`, \`PAYMENT.SIGNATURE_INVALID\`, \`REFUND.ALREADY_IN_PROGRESS\`, \`REFUND.REFUNDABLE_BALANCE_EXCEEDED\`, \`PAYOUT.BENEFICIARY_ON_HOLD\`, \`PAYOUT.MAKER_CHECKER_VIOLATION\`, \`AUTHZ.OBJECT_SCOPE_DENIED\`, and \`IDEMPOTENCY.KEY_REUSED_WITH_DIFFERENT_REQUEST\`.

Pagination contract: cursor-based keyset pagination for mutable/high-volume collections; Buyer/Seller \`limit\` default 25, maximum 100; Admin \`limit\` default 50, maximum 200; values remain configurable within those maxima; opaque cursor bound to filter/sort/tenant/scope; stable sort with unique tie-breaker; no offset pagination for financial/operational queues. Date filters are ISO-8601 UTC; UI displays Asia/Kolkata. Export endpoints are asynchronous jobs with permission, row cap, masking and audit.

| **Operation**                 | **Idempotency key scope**                                                  | **Duplicate / unknown handling**                                                                                                      |
|-------------------------------|----------------------------------------------------------------------------|---------------------------------------------------------------------------------------------------------------------------------------|
| Create quote / checkout order | principal + buyer + operation + client key + request hash                  | Same key/hash returns same quote/order reference; changed hash returns 409. Order has unique quote consumption constraint.            |
| Create payment attempt        | order + payment purpose + operation key; persist provider order/attempt ID | Never create a second attempt while first is UNKNOWN. Reconcile provider before retry; client callback is non-authoritative.          |
| Refund proposal/submission    | original payment + refund request ID/case + key + request hash             | Unique refund operation and locked refundable balance; duplicate returns original refund reference; UNKNOWN requires fetch/reconcile. |
| Shipment booking              | Seller PO/shipment attempt + booking key                                   | Unique active booking attempt; retry fetches existing provider shipment/AWB; no new label on timeout until reconciled.                |
| Payout proposal/submission    | seller payable batch + beneficiary version + payout key                    | Unique payout batch/attempt; same request replays; UNKNOWN blocks re-submit pending RazorpayX fetch/webhook/bank match.               |
| Provider webhook              | provider + provider account + provider event ID                            | Unique inbox identity; duplicate ACK after durable record; out-of-order events use aggregate version/transition guard.                |
| Beneficiary change            | seller + beneficiary change request ID + key                               | Only one active proposed change per Seller; duplicates return the existing request; activated versions are immutable.                 |

Every idempotency record stores principal, operation, resource/tenant scope, key hash, canonical request hash, state (\`IN_PROGRESS \| SUCCEEDED \| FAILED_FINAL \| UNKNOWN\`), response/resource reference, created/expiry timestamps and correlation ID. The retention horizon must exceed provider retry/replay and reconciliation horizons; exact retention is effective-dated configuration approved by Finance/Security. Keys are not an excuse to discard audit evidence.

Webhook handlers must verify signatures on the exact raw request body before JSON normalization, validate provider account and timestamp/replay policy, persist the raw-body hash and normalized payload in an encrypted/minimized inbox record, enforce unique \`(provider, provider_account_id, provider_event_id)\`, then ACK. A background processor applies domain transitions. A webhook endpoint must not perform long financial workflows synchronously.

## 19.6 Database Schema, Constraints and Migrations

PostgreSQL remains the system of record, with schema ownership and RLS rules from §§8.2, 8.6 and 8.12. The following canonical logical entities are mandatory. Existing v1.1 table names may be retained where equivalent; mapping to physical names must be recorded in Appendix A and migration DDL.

| **Domain**            | **Required logical tables / entities**                                                                                       | **Key integrity constraints**                                                                                                                             |
|-----------------------|------------------------------------------------------------------------------------------------------------------------------|-----------------------------------------------------------------------------------------------------------------------------------------------------------|
| Identity / access     | users, roles, role_grants, sessions, admin_identities                                                                        | Unique normalized phone/email where applicable; session family revocation; no client-created Admin role; immutable role grant audit.                      |
| Buyer                 | buyer_profiles, addresses, buyer_business_profiles                                                                           | FK to owner; ownership/RLS; exactly one primary address per profile where required.                                                                       |
| Seller / compliance   | sellers, seller_documents, seller_beneficiaries, beneficiary_versions, beneficiary_change_requests, verification_cases       | Unique Seller legal identifiers under approved privacy policy; document object reference and checksum; beneficiary version immutable; one active version. |
| Catalogue / pricing   | listings, offers, skus, markup_rules, price_versions, tax_rule_versions                                                      | Unique seller+SKU/offer identity; published listing must be approved and Seller active; markup version/effective date non-overlap guard.                  |
| Inventory             | inventory, inventory_reservations, stock_movements                                                                           | Nonnegative on-hand/reserved; reserved \<= sellable; unique reservation line/attempt; append-only stock movement ledger.                                  |
| Checkout / orders     | carts, quotes, quote_lines, parent_orders, seller_pos, order_lines                                                           | Unique quote consumption/order conversion; immutable order line and quote snapshots; one Seller PO per Seller grouping per parent order.                  |
| Payments / logistics  | payments, payment_attempts, shipments, shipment_events, obd_events                                                           | Unique provider payment/attempt and provider event; amount/currency/order binding; shipment-to-PO relationship; sequence and evidence ref.                |
| Cases / refunds       | cases, case_evidence, replacement_orders, refunds, refund_attempts                                                           | Refund FK to original captured payment/order line; unique refund attempt key; sum of refunds \<= refundable balance under lock.                           |
| Finance               | ledger_accounts, ledger_journals, ledger_entries, payables, payouts, payout_holds, reconciliation_runs, reconciliation_items | Unique journal source event/purpose; posted journal immutable and balanced; payout unique provider reference; no payout against held/unverified payable.  |
| Platform / governance | audit_events, outbox_events, webhook_events, idempotency_records, operation_jobs, feature_flags                              | Unique scoped idempotency key; unique provider event ID; append-only audit/outbox/inbox lifecycle; feature flags include approver and evidence.           |

The physical schema MUST include the user-requested entities \`users\`, \`roles\`, \`sessions\`, \`buyer_profiles\`, \`addresses\`, \`sellers\`, \`seller_documents\`, \`seller_beneficiaries\`, \`listings\`, \`offers/skus\`, \`inventory\`, \`stock_movements\`, \`quotes\`, \`quote_lines\`, \`parent_orders\`, \`seller_pos\`, \`order_lines\`, \`payments\`, \`payment_attempts\`, \`shipments\`, \`obd_events\`, \`cases\`, \`refunds\`, \`ledger_entries\`, \`payables\`, \`payouts\`, \`markup_rules\`, \`audit_events\`, \`outbox_events\` and \`webhook_events\`. Equivalent v1.1 names are acceptable only with a documented mapping and unchanged integrity behaviour.

Money columns use \`BIGINT\` minor units with \`CHECK (amount_minor \>= 0)\` where negative values are not meaningful; signed accounting adjustments are represented as debit/credit entries, not negative amount shortcuts. Store \`currency_code CHAR(3) CHECK (currency_code = 'INR')\` for launch. Percentages use integer basis points or decimal-safe numeric; quantities use fixed-precision integer/decimal rules by SKU unit of measure. All business times are \`timestamptz\` UTC; display conversion occurs at presentation layer.

Mandatory uniqueness and integrity: unique provider event identity; unique provider account + payment ID; unique payout provider reference; unique scoped idempotency key; unique order conversion from quote; unique active reservation per quote line/attempt; unique active seller beneficiary version; unique journal source event/purpose; unique case/refund attempt. Use partial unique indexes for active/current rows only where semantics are clear. Provider-event dedupe across time partitions must use an unpartitioned registry or equivalent globally unique key.

Confirmed order snapshot fields include seller/listing/sku IDs and versions, quantity and UOM, seller_list_price, admin_markup amount and rule version, buyer item price, tax components and rule version, delivery allocation, platform fee, discounts and funding party, seller payable base, platform margin, final parent payable, currency, rounding policy, quote ID/version, cap rule version and calculation timestamp. Snapshot fields are protected by DB permissions/triggers after confirmation. Any adjustment is a separate immutable adjustment record and journal.

Operational indexes: \`(buyer_id, created_at DESC, id)\` for parent orders; \`(seller_id, state, updated_at)\` for Seller PO queues; \`(state, next_attempt_at)\` for payment/refund/payout jobs; \`(provider, provider_account_id, provider_event_id)\` unique for inbox; \`(state, created_at)\` for reconciliation breaks; \`(seller_id, status, updated_at)\` for onboarding/listing; \`(shipment_id, occurred_at, provider_sequence)\` for tracking/OBD; \`(aggregate_type, aggregate_id, aggregate_version)\` for state history; \`(status, expires_at)\` for quote/reservation expiry. Use covering indexes selectively and validate query plans under representative data.

Migration strategy: expand -\> backfill -\> validate -\> switch reads/writes -\> contract. Each migration is versioned, reviewed, idempotent where possible and tested against production-sized anonymized data. Use transactional migrations only for safe DDL; large index builds use concurrent operations. Backfills are resumable, observable and throttled. Destructive rollback is not assumed; if data has been written in the new shape, use a forward-fix migration. A schema migration is not deployed without backup/restore point and application compatibility tests.

## 19.7 Event, Outbox, Webhook and DLQ Design

Business state and its outbox event are committed in the same PostgreSQL transaction. Publishers poll/claim unpublished outbox rows, publish to SQS Standard and mark delivery metadata. Consumers are at-least-once and must be idempotent. No consumer assumes exactly-once delivery or global ordering.

Canonical event envelope: \`eventId\`, \`eventType\`, \`schemaVersion\`, \`occurredAt\`, \`recordedAt\`, \`aggregateType\`, \`aggregateId\`, \`aggregateVersion\`, \`correlationId\`, \`causationId\`, \`tenantId\` where relevant, \`actorRef\`, \`producer\`, \`payload\`, and \`payloadHash\`. Financial and PII payloads contain references and minimum necessary data, never raw bank data, PAN, identity-document bytes or OTP.

| **Event family**                                            | **Producer / source of truth**                                 | **Consumers / effect**                                                                                   |
|-------------------------------------------------------------|----------------------------------------------------------------|----------------------------------------------------------------------------------------------------------|
| payment.captured / payment.capture_unknown / payment.failed | Payment module after verified provider evidence/reconciliation | Order confirmation, inventory finalization, ledger posting, notification and finance reconciliation      |
| seller_po.created                                           | Procurement module in the parent-order transaction             | Persist Seller PO records in CREATED; no Seller notification yet                                         |
| order.confirmed                                             | Orders module after verified payment.captured                  | Confirm parent order, transition POs to SENT_TO_SELLER, Seller notification and reporting projection     |
| obd.accepted / obd.refused / shipment.exception             | Carrier webhook inbox + validated Logistics transition         | Seller payable eligibility/hold, cases, buyer/seller notifications and finance evidence                  |
| refund.proposed / approved / processed / failed             | Cases/Payments/Finance command                                 | Refund clearing journal, order/PO read model, tax credit-note workflow and notifications                 |
| payout.proposed / approved / submitted / paid / failed      | Finance payout workflow + RazorpayX event/fetch                | Payable reservation/release, ledger, reconciliation and Seller/Admin dashboards                          |
| beneficiary.changed / hold.created / hold.released          | Beneficiary service with maker/checker audit                   | Payout eligibility cache, finance queues, risk notifications and audit                                   |
| listing.published / unpublished / stock.changed             | Catalogue/Inventory modules                                    | Meilisearch projection; hidden/blocked/paused/out-of-stock offers removed or marked unavailable per rule |

Webhook pipeline: enforce body size and TLS; validate provider signature using exact raw bytes and secret version; validate provider account and timestamp; persist inbox row and raw-body hash; reject invalid signature; dedupe by provider event ID; ACK only after durable insert; enqueue processing; validate object references and amounts; apply state transition with aggregate-version/sequence guard; post outbox event. Provider event names and payload schemas must be pinned to the contracted account/API version, not guessed from examples.

Out-of-order events: persist them even if not immediately applicable. Compare provider sequence/time and current aggregate version; fetch canonical provider state when sequence is ambiguous; apply only valid transition; mark stale/duplicate events without repeating side effects; route irreconcilable contradictions to a manual exception queue. Never reorder financial facts based only on client timestamps.

Retry uses bounded exponential backoff with jitter and maximum age based on event type/provider SLA. Transient provider/network errors retry; invalid schema/signature and permanent business conflicts go to DLQ/quarantine. Financial queue DLQ \> 0 is P1. Every DLQ item has owner, age, event ID, failure class, last error, next action, retry count, provider/account ref and related order/payment/payout. Manual replay requires a dedicated permission, reason, ticket/evidence, idempotency and audit record. Replayed messages retain original event ID and gain replay attempt metadata.

Notification delivery is a side effect only. Notification failure, delay, duplicate or template rejection MUST NOT change payment, order, shipment, OBD, refund, payable or payout state. Notifications are retried independently with per-channel delivery attempts and dead-letter handling.

## 19.8 Endpoint and Object-Level Authorization, Audit and Privacy Controls

Authorization is evaluated server-side on every request and every object. A hidden UI control is not a security boundary. Use RBAC for role/permission grants plus ABAC/object ownership, tenant scope, purpose, state, sensitivity and approval separation. Deny by default.

| **Role**            | **Endpoint / action scope**                                                                                | **Object scope and prohibitions**                                                                                                                                |
|---------------------|------------------------------------------------------------------------------------------------------------|------------------------------------------------------------------------------------------------------------------------------------------------------------------|
| Buyer               | Own profile, addresses, cart, quote, orders, payments status, cases, eligible calls                        | \`buyer_id\` from authenticated principal; may not access another Buyer, Seller-only fields, internal ledger or Admin data.                                      |
| Seller              | Own onboarding, own listings/offers/stock, own Seller POs, own shipment and own payable/payout read models | \`seller_id\` from verified role grant/RLS context; cannot change Buyer price, markup, tax, payment capture, OBD state, other Seller records or approve payouts. |
| Admin Ops / Support | Assigned Buyer/Seller/Order/Case/Call views and guarded operational commands                               | Permission + purpose code + object scope; restricted PII masked by default; no direct write to payment, ledger, delivery acceptance or payable state.            |
| Catalogue Moderator | Listing review/publish/pause/block; category and content moderation                                        | Catalogue scope only; cannot approve own Seller listing when conflict-of-interest policy disallows it; cannot change price rule unless separately authorized.    |
| Finance Maker       | Prepare refund/payout/reconciliation adjustment/markup proposal                                            | Cannot approve own proposal; amount limits and order/payable scope enforced; no beneficiary plaintext access except assigned verification workflow.              |
| Finance Checker     | Approve/reject eligible refund/payout/beneficiary/markup/adjustment proposal                               | Must differ from maker; step-up authentication and evidence; cannot alter proposal after approval without new maker version.                                     |
| Auditor             | Read approved audit, journal and reconciliation evidence                                                   | Read-only, masked by default; no write/approve/export outside approved audit purpose; access logged.                                                             |
| Executive read-only | Aggregate dashboards and approved exports                                                                  | No raw PII/bank/document access by default; aggregates only; export and row-level drilldown permission separately granted.                                       |

Maker/checker applies at minimum to refunds, payouts, beneficiary activation/change, markup/commission rules, manual ledger adjustments and high-value case outcomes. The same human identity cannot be maker and checker even through a second session or alternate role. Use independent user IDs, recent step-up/MFA, assignment and approval timestamp. Thresholds are configuration owned by Finance and pending approval; never embed monetary thresholds in code.

Admin manual correction is a guarded domain command, not an SQL edit or state dropdown. Require permission, step-up where high risk, reason code, free-text rationale, evidence reference, linked ticket, expected aggregate version, before/after diff, maker/checker if financial, and immutable audit/outbox event. Commands may add compensating entries or open a case; they MUST NOT directly overwrite captured payment, carrier delivery, OBD accepted, Seller payable or posted journal.

Canonical audit event schema: \`audit_event_id\`, \`occurred_at\`, \`actor_type\`, \`actor_id\`, \`effective_role\`, \`permission\`, \`action\`, \`resource_type\`, \`resource_id\`, \`tenant_id\`, \`purpose_code\`, \`reason_code\`, \`ticket_ref\`, \`before_value_ref\`/redacted diff, \`after_value_ref\`/redacted diff, \`evidence_refs\`, \`request_id\`, \`correlation_id\`, \`causation_id\`, \`ip_hash\`, \`device_ref\`, \`session_ref\`, \`step_up_context\`, \`maker_id\`, \`checker_id\`, \`outcome\`, \`failure_code\`, \`previous_hash\`, \`event_hash\`. Store append-only with access controls and tamper-evident hash chaining or equivalent WORM evidence; audit reads are audited too.

Privacy enforcement: use role-specific DTOs and field-level projection; mask phone/email/address/bank identifiers by default; full reveal requires field permission + purpose + reason + step-up where high-risk and creates an audit event. Encrypt sensitive PII/document references and beneficiary values with KMS envelope encryption; use per-field/application data keys where warranted; restrict decrypt to isolated worker/service roles; rotate keys and rehearse recovery. Never log raw OTP, PAN, bank account, identity document content, access tokens, payment secrets or complete addresses. Logs use redacted structured attributes, HMAC/hashed identifiers and correlation IDs.

Document upload pipeline: issue short-lived, one-object, one-purpose signed upload URL to a quarantine bucket/prefix; enforce maximum size, extension/MIME/signature allowlist and checksum; virus/malware scan and content validation; strip EXIF/metadata where appropriate; reject active content and archives unless explicitly allowed; move clean objects to private approved storage; issue short-lived signed read URLs only after permission check; log uploader, reviewer, purpose, checksum, scan result, view/download and retention action. A quarantined/unscanned file MUST NOT be available to an Admin reviewer or Seller downstream. Seller document retention/deletion is controlled by approved compliance policy.

## 19.9 Inventory, Cart, Quote and Checkout Concurrency

Checkout is all-or-nothing across all Seller lines: reserve every required inventory position or reserve none. Lock inventory rows in deterministic sorted ID order, validate offer/listing/Seller state, MOQ, order multiple, available quantity, safety stock, address serviceability, quote validity and order cap, then conditionally increment reserved quantities and append immutable stock movements. The entire reservation is one PostgreSQL transaction; provider calls occur only after commit.

Reservation record includes reservation_id, quote_id/version, order_id when converted, inventory_position_id, offer/sku version, quantity, state, expires_at, source idempotency key and release reason. State path: CREATED → HELD → CONSUMED on confirmed order; or RELEASE_PENDING → RELEASED for failed/expired/cancelled checkout. Payment UNKNOWN holds stock for a configured reconciliation window; it is not released merely because the app timed out. If late capture arrives after stock was released, re-reserve atomically or create a refund/exception case; never silently confirm an unfulfillable order.

Quote is a signed-by-reference server snapshot, not a client calculation. It includes item rows, all component prices, tax/markup/discount rule versions, delivery quote/serviceability, stock availability/reservation state, address fingerprint, cap-rule version, currency, generated_at and expires_at. Existing v1.1 initial quote/reservation TTL of 900 seconds is retained as \[ASSUMPTION — must be configurable and validated\]. Payment-unknown inventory hold of 1800 seconds is also an assumption from v1.1, not an immutable legal/business rule.

At order creation, revalidate quote expiry, SKU/offer state, quantity, available stock, MOQ/order multiple, serviceability, tax/markup versions and final parent payable. If price, stock, tax, delivery, fee, discount eligibility or serviceability changes, create a new quote and require explicit Buyer acknowledgement before payment. Expired quotes cannot be paid or converted to orders. A quote is consumed once; duplicate submissions return the same order under idempotency.

The ₹15,00,000 parent-order cap is checked against final buyer_final_payable after discounts and inclusive of tax, delivery and platform fees, subject to DEC-03 provider confirmation. Recheck the cap server-side immediately before payment attempt creation; if cap configuration changed, quote expires/recalculates according to policy and Buyer acknowledgement is required.

Concurrency acceptance: two buyers attempting to reserve the final unit cannot both succeed; no partial multi-Seller reservation is committed; duplicate checkout cannot create a second parent order or payment effect; expired quote cannot be paid; stock release is idempotent; payment UNKNOWN never triggers unsafe duplicate capture or premature stock release.

## 19.10 Refund, Reversal and Replacement Policy Engine

Refunds are linked to the original captured payment, parent order, Seller PO and order line. A refund without an original verified capture/payment reference is blocked. The system calculates refundable balance under a row lock and enforces \`sum(processed + pending + unknown refunds) \<= captured refundable amount\`, adjusted for chargeback/reversal state. Refunds may be full or partial by amount and/or quantity; partial refunds require a deterministic component allocation.

Refund allocation is controlled by an approved, effective-dated policy version. Candidate components and configurable allocation order are platform margin, tax, delivery, Seller payable and provider/platform fees, with discount funding party handled explicitly. No single allocation order becomes production policy until Finance/Tax approve it. For the no-tax/no-fee example, a full ₹105 refund reverses ₹5 platform margin and ₹100 Seller payable. Where tax/delivery/fees/discounts exist, each component is reversed according to the original snapshot, payer/funder and legal credit-note rule—not by subtracting a generic percentage.

Refund lifecycle: case eligibility → proposal → maker review → checker approval (where threshold/high-risk) → provider submission using idempotency key → provider fetch/webhook → processed/failed/unknown reconciliation → journal posting → invoice/credit-note workflow → Buyer communication. A provider timeout after submission is UNKNOWN; do not send another refund. The original order, payment and journal remain immutable; refunds create separate linked state records and compensating journals.

Replacement/complaint configuration must include eligibility window by category/condition, allowed reason codes, evidence types (images/video/carrier/OBD/packaging/call notes), quantity/partial-line support, Seller response SLA, Admin decision SLA, reverse-pickup requirement, freight responsibility, replacement stock reservation, refund path, escalation and final closure. All values and SLAs are PENDING until the Business Owner, Legal, Logistics and Finance sign the policy. General self-service returns remain OUT OF SCOPE unless explicitly approved.

Admin may decide a case within assigned permission and policy; high-risk refund/financial decisions use maker/checker. A replacement is a new fulfilment object linked to the case/original line, not an edit to the original shipment. Refused OBD is evidence for a case and hold, not an automatic return or Seller payout. Every action requires reason, evidence, actor, timestamps and audit trail.

## 19.11 Seller Payable, Payout, Beneficiary and Reconciliation

Seller payable is created from the immutable order economics and adjusted only through approved events. Eligibility requires verified Buyer payment capture, Seller PO/fulfilment status, signed OBD acceptance for applicable shipments, no unresolved refusal/missing-evidence case, no active financial/beneficiary hold, no blocking refund/chargeback/reconciliation exception and a Finance-approved payable rule version. Any post-delivery cooling/complaint window is configurable and remains pending until approved; it must not be invented by code.

Payable fields: seller_id, seller_po_id, order_line_id, source_journal_id, gross_seller_base_minor, seller-funded_discount_minor, approved_adjustments_minor, hold_minor, eligible_minor, reserved_for_payout_minor, paid_minor, currency, rule_version, eligibility_state, hold_reason, available_at, reconciliation_status and version. Seller dashboard exposes only that Seller’s balances and payout history; it does not expose platform margin or other Sellers.

Beneficiary is versioned. A bank change creates a new pending beneficiary version; the prior version remains immutable. Payouts are held while verification is pending. Independent account verification and Finance Checker approval are required before activation. Apply configured cooling/hold and risk controls; new beneficiary must not be usable by payout workers before activation event. Bank account data is encrypted, masked and only decrypted by the payout worker for the precise submission.

Payout workflow: Finance Maker proposes Seller/payable batch and beneficiary version → system validates eligible balance, no holds and payout limits → Maker submits → independent Finance Checker step-up approves → RazorpayX adapter submits idempotently → webhook/fetch confirms status → payout clearing and bank debit are reconciled → payable and Seller read model update. Payout cannot be created for unverified/held beneficiary. Same person cannot approve own proposal. Provider timeout is UNKNOWN and blocks resubmission until fetched/reconciled.

| **Reconciliation layer**                         | **Match keys / control**                                                                   | **Exception ownership and resolution**                                                  |
|--------------------------------------------------|--------------------------------------------------------------------------------------------|-----------------------------------------------------------------------------------------|
| Internal captured payments vs Razorpay payments  | payment/order/provider payment IDs, amount, currency, capture timestamp/status             | Payment Operations; investigate missing, duplicate, amount mismatch and unknown capture |
| Razorpay settlement vs bank credit               | settlement ID, UTR/reference, settlement date, gross, fee, tax, net bank credit            | Finance Operations; attach settlement file and bank statement evidence                  |
| Seller payable vs payout                         | seller_id, payable journal, payout batch, beneficiary version, amount                      | Finance Operations; identify held, underpaid, duplicate or unallocated payable          |
| Payout status vs bank debit                      | RazorpayX payout ID, provider status, UTR, bank debit, amount                              | Finance Operations; UNKNOWN/failed/duplicate debit investigation; no blind resubmit     |
| Refunds/chargebacks vs original capture          | original payment ID, refund ID, case/order line, amount and provider status                | Payments + Finance + Case Owner; prevent over-refund and reconcile reversals            |
| Fees/tax/discount/delivery/adjustments vs ledger | component rule version, invoice/credit-note reference, provider fee/tax report, journal ID | Finance Controller + Tax Owner; signed adjustment journal and reason evidence           |

Each reconciliation break records break_id, layer, source_ref, expected/actual amount, currency, amount delta, age, severity, owner, next_action, evidence_refs, related aggregate IDs, detected_at, due_at, status, resolution_code, resolved_by, reviewer and resolution journal. Unmatched items are visible in the Admin Finance queue, assigned to an owner and aged/alerted. No silent netting or direct deletion of breaks.

## 19.12 OBD Evidence and Carrier Adapter

Carrier integration is behind a provider-neutral \`CarrierAdapter\` interface. Required operations: \`checkServiceability\`, \`getRateOrServiceOptions\`, \`createShipment\`, \`fetchLabel\`, \`cancelShipment\`, \`fetchTracking\`, \`startObd\`, \`verifyObdOtp\` (where supported), \`processTrackingWebhook\`, \`processObdWebhook\`, \`fetchDeliveryEvidence\` and \`handleRefusalOrException\`. Each method returns normalized provider references and raw-provider evidence pointers; provider-specific fields remain inside the adapter.

OBD accepted evidence record: \`obd_event_id\`, shipment_id, Seller PO, carrier_code, carrier_shipment_ref/AWB, provider_event_id, event_type, provider_sequence, occurred_at, received_at, authenticated_agent_ref, otp_verification_ref, otp_verification_outcome, signature_validation_ref, source_payload_hash, evidence_object_ref, location/serviceability context where permitted, and state. Do not store or display raw OTP. Do not store unnecessary precise location data.

Backend may transition to \`DELIVERED_ACCEPTED\` only after validating carrier signature against the exact raw body, contracted provider account, shipment/AWB binding, authenticated agent reference, OTP verification reference/outcome, accepted result, event sequence, duplicate identity and allowed state transition. Carrier event is stored durably before applying the state. Client callback, Seller button and Admin manual action cannot set OBD accepted.

Refused, incomplete, unsigned, mismatched or missing OBD evidence creates a delivery exception/case and a Seller payable hold. Refusal is not automatically a return, a completed delivery or a Seller payout. Unsupported PIN code/category/item must be blocked at quote/checkout or routed to an explicitly approved exception process; the system must never silently downgrade mandatory OBD to normal delivery. Carrier contract must confirm OBD support, agent identity and OTP evidence fields per supported PIN/category.

## 19.13 Calls, Notifications and Search Projection

Agora integration uses a server-side token adapter. Tokens are short-lived, channel-scoped, participant-scoped and issued only after checking the call request/order/case relationship and Buyer/Seller/Admin participant permissions. Admin scheduling/authorization is explicit; personal phone numbers are never exposed. Call states and history are stored in the platform database. Recording is OFF by default; any recording requires separate Legal/Privacy approval, notice/consent, restricted access, retention and deletion policy. Agora webhook is verified and does not itself grant user authorization.

Notification ownership matrix: Identity owns OTP/security notifications; Orders owns order/PO lifecycle; Payments owns capture/refund status; Logistics owns tracking/OBD; Cases owns complaint/replacement; Finance owns payable/payout/beneficiary; Calls owns schedule/join reminders; Platform owns outage/security notice. Each business event writes notification intent through outbox. Delivery attempts record channel/provider/template version, status, retry, provider reference and failure. Delivery failure MUST NOT mutate the originating business state.

Meilisearch is a rebuildable projection, not a source of truth. Only approved, published, active-Seller listings with valid availability may be searchable. Blocked, hidden, rejected, paused, archived or ineligible/out-of-stock offers must be removed or marked unavailable according to the catalogue policy and cannot enter checkout. Search projection updates use outbox events, idempotent versioned upserts/deletes, indexing lag metrics and periodic reconciliation against PostgreSQL. Search outage must not affect order/payment/checkout correctness; DB fallback and graceful degradation remain in force.

Acceptance: only eligible Buyer/Seller/Admin participants can receive and use Agora tokens; expired token cannot join; no personal phone exposure; call failure does not cancel order. A blocked listing cannot appear in search or checkout even if a stale index document exists; checkout revalidates publication/stock from PostgreSQL.

## 19.14 Admin Portal Data Contracts, KPI and Report Definitions

| **Admin page**           | **Required read-model contract (minimum)**                                                                                                                                                                  | **Permission / masking**                                                       |
|--------------------------|-------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------|--------------------------------------------------------------------------------|
| Overview                 | Parent order count/value, Seller PO count, captured collections, outstanding Seller payable, platform margin, refund/payout exceptions, OBD exception count, onboarding queue, stale webhook/DLQ/search lag | Executive aggregates by default; drilldown scopes separately permitted         |
| Buyers                   | Buyer ID, business name, verification/profile completion, masked phone/email, order counts/value by date basis, cases and risk flags                                                                        | Support/Buyer permission; contact reveal purpose/reason audited                |
| Sellers & Verification   | Seller ID, legal/business name, onboarding status, document checklist/expiry, moderation, serviceability, PO counts, payable/payout summary                                                                 | KYC fields masked; document reveal separately permissioned and audited         |
| Products & Catalogue     | Listing/offer/SKU, Seller, category, moderation state, stock availability, MOQ/multiple, current price versions, markup rule reference                                                                      | Catalogue permission; Seller price and Buyer display price are distinct fields |
| Orders & Fulfilment      | Parent order, Seller POs, lines, payment capture reference/status, shipments/AWB, OBD state/evidence refs, cases and SLA                                                                                    | Order scope; no raw OTP or unrestricted Buyer address display                  |
| Finance                  | Captured vs settled, Seller payable, platform margin, tax/delivery/fee components, refunds, payouts, reconciliation breaks, journals                                                                        | Finance scopes; maker/checker separation; no arbitrary journal edit            |
| Calls & Support          | Call request, participants, schedule, session status, support/case linkage, attendance, incident history                                                                                                    | Only eligible participants; no phone number or recording by default            |
| Reports & Analytics      | Versioned metric definitions, date basis, filters, cohort, rows, aggregates, export job/status                                                                                                              | Export permission, row cap, masking, audit, CSV injection protection           |
| Risk, Access & Settings  | Admin users/roles, permission grants, step-up events, maker/checker queues, audit/security search, platform operations, provider health, feature flags and decision gates                                  | Least privilege; immutable audit; dual-control for sensitive settings. Audit & Security and Platform Operations remain separately permissioned. |

Metric definitions (definitions must be stored in \`metric_definition\` with version, owner and effective date): parent orders = distinct parent_order_id; Seller POs = count of Seller-specific PO records; one parent with three Sellers counts as one parent order and three Seller POs. GMV = gross Buyer merchandise value under the approved metric definition (exclude tax/delivery/platform fee and display discount treatment explicitly); do not use final collection as GMV. Buyer collection = captured amount. Seller payable = liability owed to Sellers, net of approved adjustments/holds. Platform margin = markup plus approved platform fees less platform-funded discounts/adjustments; it is distinct from GMV and Seller payable. Platform revenue = only the amount Finance approves as recognized revenue under DEC-01/accounting policy. Contribution profit = platform margin/revenue measure less defined variable costs (gateway fee, platform-funded freight, variable support/refund costs etc.) using an explicit versioned formula. Net profit is unavailable from marketplace operational data alone unless corporate overhead/GL inputs are integrated; do not label contribution profit as net profit.

Date basis MUST be named per metric: order_created_at, payment_captured_at, delivery_obd_accepted_at, provider_settled_at, payout_paid_at, refund_processed_at or case_closed_at. Storage is UTC; default Admin reporting display timezone is Asia/Kolkata, with timezone selector and date-range inclusivity documented. Cohort basis and cancellation/refund inclusion rules must be visible in the report metadata.

Finance dashboards SHOULD use a collection-to-settlement-to-bank bridge, Seller payable-to-payout bridge, margin component waterfall and assigned reconciliation exception table. Do not use misleading pie charts that merge GMV, revenue, Seller payable and platform margin. The ₹105 illustration must display Buyer collection ₹105, Seller payable ₹100 and platform margin ₹5 in separate measures; Admin dashboard MUST NOT label ₹105 as platform revenue or ₹100 Seller payable as profit.

Exports require a specific permission, user purpose, filters, row cap, async job, expiring download link, masked fields, watermark/manifest and audit event. CSV output must neutralize formula injection. Exporting raw bank/KYC data is disabled by default and requires a separately approved workflow.

## 19.15 Non-Functional Requirements, SLOs, DR, Security Testing and QA Matrix

Initial planning capacity retained from the HLD/v1.1 baseline: approximately 1,000 daily guest/Buyer visitors; 200 peak concurrent users; 50 sustained API RPS and 100 burst RPS; 100 orders/day; 10 checkout creations/minute; 300 payment attempts/hour; 25,000 active product documents; 25 GB/year planning DB growth and 250 GB/year object-storage growth. These are initial test assumptions, not proven capacity. Load testing must model multi-Seller orders, 15 lakh parent-order payloads, payment retries and webhook bursts; revisit from production telemetry.

| **Service / signal**                  | **Target or alert threshold**                                              | **Owner / action**                                     |
|---------------------------------------|----------------------------------------------------------------------------|--------------------------------------------------------|
| Core API availability                 | 99.9% monthly target                                                       | SRE; incident runbook and error-budget review          |
| DB-backed API reads / ordinary writes | p95 \<=300 ms reads; \<=500 ms writes excluding third-party calls          | Backend/SRE; query and pool saturation review          |
| Payment intent API                    | p95 \<=2 s when provider responds; otherwise explicit pending/unknown      | Payment Ops; never convert provider timeout to failure |
| Search                                | 99.5% availability; p95 \<=300 ms; freshness p95 \<=60 s                   | Search Ops; monitor projection lag and DB fallback     |
| Notification enqueue                  | p95 \<=5 s from outbox commit                                              | Notification owner; retry/DLQ independently            |
| Payment webhook queue                 | \>5 min P2; missed captured-state update or suspected duplicate payment P1 | Payment Ops; webhook backlog/reconciliation runbook    |
| Outbox / general queue age            | oldest unpublished \>10 min P2; financial DLQ \>0 P1                       | Platform/queue owner; inspect and replay with audit    |
| Payout unknown / duplicate debit      | beyond provider SLA/reconciliation age P2; duplicate bank debit P1         | Finance Ops; freeze resubmission and reconcile         |
| Search lag / document                 | p95 \>60 s for 5 min P2; one doc \>5 min P2                                | Search Ops; repair or rebuild projection               |
| Database recovery                     | RPO 15 min target; restore/failover RTO 2 hours target                     | DBA/SRE; quarterly restore and DR evidence             |

DR and backup: encrypted automated backups and point-in-time recovery; backup retention follows approved policy; separate KMS recovery plan; protect backups from production compromise; document RPO/RTO, dependency restore order, credential rotation and evidence. Rehearse full restore at least quarterly and after major infrastructure changes, including PostgreSQL, object store documents, secrets/key recovery, SQS/DLQ replay, outbox/inbox consistency, search rebuild and provider webhook catch-up. Record achieved RPO/RTO and gaps; a backup success metric is not a restore test.

Security testing before production: threat model for payments, seller isolation, KYC documents, webhook trust and payout workflows; independent penetration test; API and mobile authorization matrix tests; RLS negative tests using non-owner/non-BYPASSRLS runtime role; PII masking/log leakage tests; KMS/decryption and break-glass review; upload malware/MIME/size/signed-URL tests; SSRF, IDOR, CSRF/XSS/SQLi, rate-limit, replay and secret scanning; dependency/SAST/DAST/container/IaC scans. Critical/high findings block launch unless the Security Officer and accountable executive approve a time-bounded documented exception where legally permissible.

| **QA scenario**                                      | **Expected invariant / release evidence**                                                                       |
|------------------------------------------------------|-----------------------------------------------------------------------------------------------------------------|
| Duplicate Razorpay payment webhook                   | One provider inbox identity; one captured transition; one journal allocation; one order confirmation            |
| Out-of-order carrier tracking/OBD event              | Invalid/stale event does not regress state; evidence stored; fetch/reconcile or exception case                  |
| Concurrent final-stock checkout                      | Only one reservation succeeds; other receives conflict; no oversell or partial multi-Seller hold                |
| Duplicate checkout request / same idempotency key    | Same parent order returned; no second order/payment/stock reservation                                           |
| Payment provider timeout / capture UNKNOWN           | State remains unknown; inventory held per policy; no fulfilment or duplicate attempt until reconciled           |
| OBD refusal / missing agent or OTP evidence          | No delivered-accepted state; case and Seller payable hold created                                               |
| Full and partial refund                              | Original capture referenced; refundable balance locked; component allocations/journals balanced; no over-refund |
| Payout submission timeout / provider failure         | UNKNOWN or FAILED based on provider evidence; no duplicate bank instruction; payable remains traceable          |
| Beneficiary change during payout proposal            | New version remains held; payout to it blocked until independent verification and checker approval              |
| Maker/checker self-approval                          | Same identity rejected at API/service layer regardless of UI, session or alternate role                         |
| Blocked listing stale in search index                | Checkout source-of-truth rejects listing; projection repair alert raised                                        |
| Document upload with malware/invalid MIME            | Object stays quarantined; no reviewer/download access; security event and rejection recorded                    |
| Unauthorized Buyer/Seller/Admin object access        | Object-level deny; no data leakage; security/audit signal recorded                                              |
| Financial journal imbalance / duplicate source event | Transaction rejected; no partial journal; duplicate returns original posted result                              |

Production release gates: DEC-01/02/03 signed; P-01..P-19 evidence accepted where applicable; complete OpenAPI and event JSON Schema registries in CI; all state-transition and idempotency tests green; no Critical/High security findings without formally approved exception; payment capture and settlement reconciliation tested; maker/checker and beneficiary hold tested; OBD support confirmed for each enabled PIN/category; restore/DR rehearsal complete; provider webhooks and DLQ replay exercised; production runbooks and on-call assigned. If any critical acceptance criterion fails, production go-live is blocked.

## 19.16 ENG-01 to ENG-24 Closure and Traceability

| **Gap ID** | **LLD closure location**        | **Acceptance evidence required**                                                                  | **Status**                                        |
|------------|---------------------------------|---------------------------------------------------------------------------------------------------|---------------------------------------------------|
| ENG-01     | §19.1 DEC-01/02/03              | Signed Legal + Finance + provider decisions; production feature flags remain disabled until READY | DESIGN DEFINED; SIGN-OFF PENDING                  |
| ENG-02     | §19.2                           | Pricing unit tests for ₹100 + ₹5; seller/admin DTO assertions; versioned markup approval          | DESIGN DEFINED; RULE APPROVAL PENDING             |
| ENG-03     | §19.3                           | Balanced journal tests, full refund reversal, settlement/payout reconciliation                    | DESIGN DEFINED; FINANCE MAPPING PENDING           |
| ENG-04     | §19.4                           | Transition table + exhaustive legal/illegal transition tests for 12 aggregates                    | DESIGN DEFINED; IMPLEMENTATION TESTS PENDING      |
| ENG-05     | §19.5                           | OpenAPI 3.x artifact, schema validation, client mock and compatibility CI                         | CONTRACT SPECIFIED; ARTIFACT PENDING              |
| ENG-06     | §19.6                           | PostgreSQL migrations, unique constraints, snapshot immutability and index plan                   | SCHEMA SPECIFIED; MIGRATIONS PENDING              |
| ENG-07     | §19.7                           | Duplicate/out-of-order signature, inbox, outbox, retry and DLQ replay tests                       | DESIGN DEFINED; TEST EVIDENCE PENDING             |
| ENG-08     | §19.5                           | Idempotency integration tests for checkout/payment/refund/shipment/payout/webhook/beneficiary     | MATRIX SPECIFIED; TEST EVIDENCE PENDING           |
| ENG-09     | §19.8                           | Role × endpoint × object negative matrix, maker/checker and step-up evidence                      | DESIGN DEFINED; AUTHZ TESTS PENDING               |
| ENG-10     | §19.8                           | Immutable audit schema and evidence for before/after, actor, reason, correlation, reviewer        | SCHEMA SPECIFIED; IMPLEMENTATION PENDING          |
| ENG-11     | §19.8                           | Masking tests, KMS decrypt-role tests, no-PII log scan and access audit                           | CONTROLS SPECIFIED; SECURITY EVIDENCE PENDING     |
| ENG-12     | §19.8                           | Quarantine/scan/signed URL/retention tests including malicious file fixtures                      | PIPELINE SPECIFIED; TEST EVIDENCE PENDING         |
| ENG-13     | §19.9                           | Concurrent stock-race and atomic multi-Seller rollback tests                                      | ALGORITHM SPECIFIED; TEST EVIDENCE PENDING        |
| ENG-14     | §19.9                           | Expired quote, changed price/stock/tax/serviceability acknowledgement tests                       | CONTRACT SPECIFIED; TEST EVIDENCE PENDING         |
| ENG-15     | §19.10                          | Full/partial refund allocation policy signed; 105→5+100 reversal case tested                      | DESIGN DEFINED; POLICY SIGN-OFF PENDING           |
| ENG-16     | §19.11                          | OBD/payable holds, beneficiary version, maker/checker and RazorpayX idempotency evidence          | DESIGN DEFINED; PROVIDER/FINANCE TESTS PENDING    |
| ENG-17     | §19.11                          | Payment-settlement-bank-payout-refund-ledger match and assigned exception dashboard               | MODEL SPECIFIED; DRILL PENDING                    |
| ENG-18     | §19.12                          | Signed carrier OBD event schema, agent/OTP references, refusal and evidence test                  | SCHEMA SPECIFIED; CARRIER CONFIRMATION PENDING    |
| ENG-19     | §19.10                          | Approved replacement/refund windows, reason/evidence/freight/SLA policy                           | ENGINE SPECIFIED; BUSINESS/LEGAL APPROVAL PENDING |
| ENG-20     | §19.8                           | Manual command tests prove no direct overwrite; reason/evidence and compensating journal          | GUARD SPECIFIED; TEST EVIDENCE PENDING            |
| ENG-21     | §19.14                          | Metric dictionary and report contract tests proving GMV/revenue/payable/margin separation         | DEFINITIONS SPECIFIED; FINANCE SIGN-OFF PENDING   |
| ENG-22     | §19.15                          | Load, SLO, restore/DR, pen test, incident and runbook evidence                                    | TARGETS SPECIFIED; TESTS/DRILL PENDING            |
| ENG-23     | §19.1, §19.12, §19.13 and §17.4 | Written Razorpay/RazorpayX/carrier/Agora capability matrix and sandbox certification              | PROVIDER CONFIRMATION PENDING                     |
| ENG-24     | §19.15                          | QA matrix automated and critical acceptance suite green in CI/staging                             | MATRIX SPECIFIED; EXECUTION PENDING               |

Status interpretation: “DESIGN DEFINED” closes the documentation gap only. It MUST NOT be represented as implementation complete, provider-ready, legally approved or production-ready. Update status only with repository artifact/test run reference, owner, reviewer and approval date.

## 19.17 Implementation and change-control rules

> 1\. Land the OpenAPI contract, state transition enums/guards, entity schema and event JSON Schemas before parallel mobile/web/backend implementation. Generate client mocks/types from the same contract in CI.
>
> 2\. Implement pricing and quote calculation as a deterministic pure domain service with versioned rule inputs; add golden test cases for seller ₹100 + markup ₹5 and for tax/discount/freight component combinations.
>
> 3\. Implement payment/webhook inbox and idempotency before enabling any live PG collection; persist provider references and make UNKNOWN a first-class state.
>
> 4\. Implement ledger posting, reconciliation and refund allocation before live refunds or payouts. A payment success UI is not proof of money movement or accounting closure.
>
> 5\. Implement carrier adapter and OBD evidence before enabling a PIN/category for dispatch. A manual Admin delivery override is not an acceptable fallback.
>
> 6\. Implement role/object-level authorization, maker/checker, audit, masking and file quarantine as server/database controls—not UI-only behaviour.
>
> 7\. Run concurrency, transition, duplicate/out-of-order webhook, money rounding, payout unknown and refund overrun suites in CI and staging; attach evidence to release gates.
>
> 8\. Any change to financial model, pricing formula, tax treatment, cap scope, provider, state machine, schema, webhook semantics or authorization requires an ADR, backward-compatible migration plan and approval by the responsible domain owner.
>
> Final release principle: production readiness is earned by signed decisions, working controls, test evidence and operational rehearsal. The presence of a section or class in this LLD is not proof of a provider capability, legal model, tax rule or completed implementation.

# Appendix E. Decision, API and evidence artefact checklist

| **Artefact**                  | **Minimum contents**                                                                                                              | **Owner / approval**                      | **Release use**                                       |
|-------------------------------|-----------------------------------------------------------------------------------------------------------------------------------|-------------------------------------------|-------------------------------------------------------|
| ADR-DEC-01                    | Seller-of-record/principal-agent model, contracts, invoice issuer, title/risk, funds flow, tax/accounting mapping                 | Legal + Business + Finance + Tax          | Mandatory for production financial enablement         |
| ADR-DEC-02 / provider matrix  | Razorpay PG, RazorpayX, explicit Route exclusion, APIs/SDK versions, methods, caps, webhook events, payout/reconciliation support | Payment Ops + Finance + Provider Owner    | Mandatory for live collection/refund/payout           |
| ADR-DEC-03 cap policy         | INR 15 lakh parent payable definition, inclusion/exclusion, method/account limits, failure handling                               | Finance + Product + Legal + PG Provider   | Mandatory for checkout/payment release                |
| OpenAPI 3.x source            | All routes, schemas, authz, idempotency, error models, pagination, examples and CI diff                                           | Backend/API Lead                          | Required for frontend/backend parallel development    |
| Event JSON Schema registry    | Outbox and provider event schemas, versions, compatibility and consumer contract tests                                            | Backend Integration Lead                  | Required for event worker release                     |
| DB migrations and ERD         | Physical mappings, indexes, constraints, RLS policies, immutable snapshots and rollback/forward-fix plan                          | Backend/DBA                               | Required before schema deployment                     |
| Finance chart/journal mapping | COA, debit/credit templates, refund rules, tax/invoice mapping, settlement and payout reconciliation                              | Finance Controller + Tax Counsel          | Required before live capture/refund/payout accounting |
| Carrier OBD contract pack     | Serviceability, booking, label, signed tracking/OBD, agent and OTP reference, refusal, PIN coverage                               | Logistics + Carrier Provider              | Required before enabling each PIN/category            |
| Agora security pack           | Token scope/TTL, participant roles, recording policy and webhook verification                                                     | Realtime Owner + Security + Legal/Privacy | Required before live calling                          |
| Security/DR test evidence     | Pen-test closure, RLS and authZ tests, PII log scan, malware test, restore/DR and on-call proof                                   | Security + SRE + DBA                      | Required for production go/no-go                      |

Evidence references must be durable, permission-controlled and retained according to the approved records policy. Record an artifact URL or repository commit, content hash, owner, reviewer, status and approval timestamp. A placeholder such as \`\[PENDING\]\` is intentionally not evidence and does not close the gate.




# 20. Solo-Developer Execution Baseline and API Security Architecture

## 20.1 Purpose and status

This section converts the v1.2 design into a practical, no-ambiguity implementation baseline for a single developer. It selects engineering defaults that can be implemented immediately in local, development and provider-sandbox environments. It does not silently decide legal, tax, accounting, contractual or provider-account facts.

**Development decision:** implementation may begin immediately. Do not wait for client approval to create modules, screens, migrations, tests, provider adapters, sandbox integrations, mock flows or operational dashboards described here. Use the selected technical defaults below.

**Production boundary:** the system MUST remain fail-closed for live collection, invoice issuance, ledger revenue recognition, refund execution, Seller payout and OBD-dependent dispatch until the exact release gate and evidence in v1.2 §§17 and 19 is satisfied. This is not a blocker to developing and testing those workflows against local mocks and provider sandbox accounts.

No architecture can truthfully promise a “100% secure” or “100% working” application. The engineering objective is defence in depth, measurable reliability, tested failure handling, monitored operations and a controlled response to defects and incidents.

## 20.2 Security truth: an API cannot be made callable only by an official mobile app

The mobile application is distributed to devices controlled by users. Its code, network requests and embedded configuration can be inspected, modified or replayed. A determined party can reproduce HTTP requests without using the official app. Therefore:

1. There MUST be no mobile-embedded API secret, shared password, private signing key, permanent API key or provider credential. Obfuscation, a custom `X-App-Secret`, User-Agent, Origin, bundle ID header or hardcoded HMAC secret is not an authentication control.
2. CORS is a browser-enforced policy. It can restrict browser JavaScript origins for the Admin web surface, but it does not restrict native React Native clients, curl, scripts or modified applications.
3. The API is treated as an internet-reachable interface. Every non-public operation MUST authenticate the caller and authorize the exact action against the requested object, tenant, state and purpose on the server.
4. App/device attestation raises the cost of abuse; it does not prove the user is authorized and does not replace authentication, authorization, rate limits or fraud controls.
5. The security target is **only authenticated and authorized users/services can perform permitted operations**, not “only packets originating from our APK/IPA can reach the server”.

Any requirement that an endpoint is “app-only” is implemented as a protected mobile API scope plus valid user session, current role grant, object ownership, rate limits and attestation/risk policy. It is never implemented using a reusable secret inside the app.

## 20.3 Chosen API ingress model

Use one API Gateway REST + WAF public edge for mobile APIs and public catalogue/authentication endpoints. API Gateway forwards to the private VPC ingress already specified in §2.4. ECS tasks, PostgreSQL, Redis, SQS, object storage and provider credentials are not publicly addressable. The Admin browser talks only to the Next.js Admin Backend-for-Frontend (BFF); it does not call internal Admin backend routes directly.

| Caller / endpoint class | Network entry | Required proof | Server authorization |
|---|---|---|---|
| Guest catalogue and app configuration | Public API Gateway + WAF | No user token; abuse controls | Public-read allowlist only; no private fields or mutations |
| Sign-up, OTP request/verify, refresh | Public API Gateway + WAF | Challenge/device binding and rate limits; token issued only after valid proof | Purpose-bound challenge, attempt, replay and velocity checks |
| Buyer/Seller mobile APIs | Public API Gateway + WAF | Cognito access JWT; app attestation/risk proof for protected mutation classes | Active role grant, permission, Buyer ownership or Seller tenant scope, state guard and object-level authorization |
| Admin browser | Admin web origin → Next.js BFF | Secure server-side session; MFA/step-up for high-risk operations; CSRF protection | BFF forwards a short-lived user access token/server assertion; backend re-checks Admin permission and object scope |
| Admin backend APIs | Private ingress from BFF workload only | Workload identity/mTLS or equivalent private service authentication, plus Admin user context | Admin RBAC/ABAC, purpose, step-up, maker/checker and audit |
| Provider webhooks | Dedicated public webhook routes | Provider signature over exact raw body; account binding, timestamp/replay policy, durable event dedupe | Provider adapter verifies event and maps to allowed transition; no user session assumed |
| Internal workers | Private network/queue only | IAM task role and least-privilege workload identity | Narrow worker permissions, explicit tenant context, idempotency and audit |
| Health/readiness | Private load-balancer or restricted operational route | Workload/monitoring network identity | Minimal status only; never expose dependency credentials/configuration |

**Admin BFF requirements:** store identity-provider tokens server-side; browser cookie is `Secure`, `HttpOnly`, `SameSite=Lax` or stricter where compatible, rotated and short-lived. Apply anti-CSRF token/origin validation to cookie-authenticated state changes. Do not place access/refresh tokens in localStorage, URL, browser logs or analytics. Admin BFF-to-API traffic uses private network restrictions and workload authentication. The forwarded user context is short-lived and audience-bound; the backend verifies signature, issuer, audience, expiry, role version and current database grants.

**CORS:** exact allowlist for the Admin web origin only. CORS is an additional browser control, not the API authorization layer. Do not add wildcard origins with credentials.

## 20.4 Authentication and authorization pipeline

Every protected request follows this order. A failure at any stage denies the request and emits a safe security/audit signal.

1. **Edge controls:** TLS, WAF managed rules, request-size limits, path/method allowlist, coarse IP throttles and bot/rate controls. Reject malformed HTTP, unsupported content types and excessive payloads.
2. **Credential validation:** verify Cognito JWT signature against JWKS, issuer, audience/client, token_use, expiry, not-before and allowed algorithm. Cache JWKS safely with key-rotation refresh. Never accept a token from a query parameter.
3. **Session and role validation:** confirm session/device is active where required; resolve current role grant and `roleVersion` from the database. A role claim in a stale token is only a hint.
4. **App integrity/risk:** verify platform attestation on protected mobile mutations according to §20.5. Bind the fresh nonce to user/session, device registration, app identifier, endpoint/action and short expiry. Reject replayed or invalid attestations for high-risk actions.
5. **Permission check:** evaluate role + permission + action + purpose + environment/step-up requirements. Deny by default.
6. **Object/tenant check:** derive `buyer_id` or `seller_id` from the authenticated server-side grant, not request body/query. Confirm requested object belongs to that scope and is in a valid state.
7. **Domain transition and evidence:** run state-machine guards, price/stock/payment/refund/payout controls and evidence checks inside the owning domain service.
8. **Persistence and audit:** transactionally persist business state, audit record and outbox event. Never report success before commit.

NestJS implementation order: `RequestContextMiddleware` → `JwtAuthGuard` (or provider-webhook verifier for webhook routes) → `SessionGuard` → `ActiveRoleGuard` → `PermissionGuard` → `AppAttestationGuard` when route policy requires it → `ObjectScopeGuard` → DTO validation pipe → application use case / domain transition. The exact order may be adapted to NestJS guard execution, but no controller may bypass the same policy chain. Use explicit route metadata such as `@PublicRead()`, `@RequirePermission('orders.create')`, `@RequireAttestation('HIGH')` and `@ObjectScope('buyer-order')`; do not infer policy from URL text.

Use the existing PostgreSQL RLS model from §§8.6 and 8.12 as defence in depth. API/worker runtime roles are not table owners, superusers or `BYPASSRLS`. Tenant context is resolved from validated identity and set with transaction-local `SET LOCAL`/`set_config(..., true)` inside the same transaction. Missing tenant context returns no rows. Connection-pool reuse tests MUST prove context is cleared after commit and rollback.

## 20.5 Mobile app integrity, device and abuse controls

- Android: integrate Google Play Integrity API through a backend-verifiable nonce-bound request. Verify package name, signing-certificate digest, request hash, timestamp and verdict on the server. Never trust a boolean sent by the app.
- iOS: integrate Apple App Attest where supported, with server challenge, attestation/assertion verification and key-registration lifecycle. DeviceCheck/risk fallback may be used only under an explicit route policy; do not treat it as equivalent evidence to App Attest.
- Bind the attestation nonce to the exact method, normalized path, body hash, user/session, device registration and a short validity period. Persist nonce consumption to block replay.
- Require stronger attestation for high-risk operations: checkout/order creation, payment-attempt creation, address/phone/bank changes, Seller stock changes, refund requests and other abuse-prone mutations. Route policy must be configurable and versioned.
- Invalid attestation blocks high-risk operations. A temporary attestation provider outage returns a controlled retryable failure for high-risk actions; do not silently downgrade to unauthenticated trust. Public catalogue reads may remain available.
- Root/jailbreak, emulator, debugger, tampered binary and device-risk signals are signals for policy/risk scoring. Do not rely on any single client-side detection as proof.
- Rate limit by IP, user, phone lookup HMAC, device registration, route, Seller and business aggregate as applicable. Use WAF edge throttles plus Redis/application counters and durable limits for security-sensitive workflows. Return `429` with `Retry-After`.
- Add account/device session revoke, suspicious-login alerts, refresh-token rotation/reuse detection, login velocity controls and step-up authentication for Admin/Finance/high-risk account changes.

Certificate pinning may be used as an additional mobile hardening control only with a documented certificate/key rotation and emergency recovery plan. Pinning is not a substitute for TLS validation or server authentication and must not make a certificate rotation capable of bricking every installed app.

## 20.6 Webhook and service-to-service isolation

Provider webhooks are not authenticated like mobile users. Each provider adapter MUST:

1. Preserve exact raw request bytes before JSON parsing.
2. Verify the provider signature/MAC using the correct environment/account secret and supported signature algorithm; compare in constant time.
3. Enforce provider account binding, event timestamp/replay policy where supported, payload size and content-type limits.
4. Store provider, account, provider event ID, raw-body hash, normalized payload, received timestamp and verification result in the durable inbox with a unique provider-event constraint before returning success.
5. Return a fast acknowledgement after durable acceptance; perform business transitions asynchronously.
6. Treat duplicate events idempotently and stale/out-of-order events using aggregate version/sequence guards plus provider fetch/reconciliation.
7. Keep webhook secrets in AWS Secrets Manager; use separate credentials per environment and rotate them with a rehearsed runbook.

IP allowlists, private connectivity, mTLS and provider source-range checks are useful additional layers only where the provider supports stable documented ranges. They MUST NOT replace cryptographic signature verification. No webhook may directly set payment captured, OBD accepted or payout paid without evidence validation.

Worker-to-worker and internal service calls use IAM task roles, private security groups and least-privilege queue/database/object permissions. Never expose internal command endpoints publicly. Use separate database roles for API, migrations, worker classes and reporting.

## 20.7 Fixed engineering choices for the solo build

The following are engineering defaults and do not require a new product-permission round. They preserve v1.2/HLD choices:

| Concern | Fixed development choice | Rule |
|---|---|---|
| Architecture | NestJS modular monolith; separate API and worker processes from same codebase | No microservices for launch |
| Backend language | TypeScript, strict mode | No `any` in domain/financial/auth code except isolated adapters with validation |
| ORM / migrations | TypeORM, explicit committed migrations | `synchronize: false` in every shared/production environment; schema changes only via reviewed migrations |
| Database | PostgreSQL; one schema per bounded context | Writer for checkout, inventory, authorization and finance; RLS required for Seller-owned data |
| API style | REST JSON under `/api/v1` | OpenAPI 3.x generated from NestJS route/DTO metadata; breaking changes use `/api/v2` |
| API errors | RFC 7807 `application/problem+json` | Stable `code`, `errorClass`, safe `detail`, `retryable` flag, `fieldErrors`, `requestId`, `correlationId` and `traceId` |
| IDs / time | UUIDv7 internal IDs; UTC persistence | Display time in Asia/Kolkata; provider IDs stored separately |
| Money | INR integer paise (`BIGINT`) | No floating point; use decimal-safe parser/calculator and balanced journal posting |
| Idempotency | Required on all externally retriable mutations | Same key/hash replays result; same key/different hash is `409`; unknown provider outcome reconciles before retry |
| Async jobs | Transactional outbox + SQS Standard + DLQ | At-least-once delivery; idempotent consumers |
| Cache | Redis only for cache, rate counters and short-lived coordination | Never the financial, payment, inventory or order source of truth |
| Search | Meilisearch CE as rebuildable projection | PostgreSQL remains authoritative; unavailable search cannot corrupt checkout |
| Files | Private S3 quarantine/clean prefixes + malware scan + KMS | Never serve quarantined or unscanned documents |
| Admin | Next.js BFF with server-side session | Browser never holds provider secrets or internal service credentials |
| Deployment | AWS Mumbai (`ap-south-1`) per HLD | Separate AWS accounts/environments or equivalent hard isolation for dev/staging/prod |
| Contracts | `packages/contracts` | Generated OpenAPI artifact and versioned event JSON Schemas are CI outputs and source-controlled artifacts |
| Tests | Jest + Supertest for backend; Playwright for Admin; Maestro or Detox for mobile E2E | Critical financial/state/auth tests run in CI; provider mocks and sandbox suites are separate |
| Observability | Structured redacted logs, correlation IDs, OpenTelemetry-compatible traces/metrics and CloudWatch alarms | No secrets, raw OTP, full PAN/bank, payment credentials or full address in logs |

Keep the existing TypeORM/SQL layering. Domain entities must not depend on NestJS or provider SDK types. Provider integrations are behind ports/adapters. Do not add a new framework, queue, database, microservice or state-management dependency without a measurable need.

## 20.8 Environment and feature-flag policy

Use four profiles: `local`, `development`, `staging` and `production`. Local uses Docker Compose with PostgreSQL, Redis and LocalStack or deterministic in-memory adapters where practical. Development and staging use isolated AWS resources and sandbox provider credentials. Production uses separate secrets, provider accounts/configurations and least-privilege IAM.

Required fail-closed flags/configuration:

| Flag / setting | Local | Development / staging | Production initial state |
|---|---|---|---|
| `COMMERCE_LIVE_ENABLED` | false; mock allowed | false; sandbox only | false until DEC-01/02/03 and applicable gates |
| `PAYMENTS_LIVE_ENABLED` | false | false; provider test mode only | false until P-03/P-05 and DEC-02 evidence |
| `INVOICES_LIVE_ENABLED` | false; fixture only | false; test templates only | false until DEC-01, P-02/P-14 and tax sign-off |
| `REFUNDS_LIVE_ENABLED` | false; mock | false; sandbox only | false until refund/tax/provider gates pass |
| `PAYOUTS_LIVE_ENABLED` | false; mock | false; sandbox only | false until P-04/P-12 and Finance/provider evidence |
| `OBD_LIVE_ENABLED` | false; simulated carrier | false; carrier sandbox | false per PIN/category until signed carrier contract and evidence |
| `AGORA_LIVE_ENABLED` | false; mock | test app only | false until P-07 and security/privacy evidence |
| `DOCUMENT_REVIEW_ENABLED` | local scanner/mock | real scanning in non-prod | only after scan pipeline security tests pass |

Feature flags are server-side only, stored with version, owner, reason, approval/evidence reference and effective time. The client cannot enable a feature by sending a header or request field. A deployment must fail startup or keep a dependent route disabled when mandatory production secrets, issuer/audience values, KMS key, database TLS, provider credentials or flag approvals are missing. Never default a production environment to sandbox or to live mode.

## 20.9 Repository and implementation workflow

Use a single monorepo aligned with §7.1:

- `apps/api` — NestJS REST API.
- `apps/worker-*` — outbox, payment webhook, reconciliation, delivery, search, notifications and document workers; same domain/application packages.
- `apps/admin-web` — Next.js Admin BFF and portal.
- `apps/mobile` — React Native Buyer/Seller app.
- `packages/contracts` — OpenAPI DTOs/types and event JSON Schemas.
- `packages/domain-kernel` — Money, ID, clock, result/error primitives only.
- `packages/test-fixtures` — deterministic fixtures and provider simulators.
- `infra` — IaC, environment manifests and alarms; never commit secrets.
- `docs/adr`, `docs/runbooks`, `docs/security` — decisions, operational and security evidence.

Build vertical slices in this order:

1. **Foundation:** repository/CI, local Compose, NestJS health, TypeORM migrations, structured logging, request IDs, configuration validation, secrets and environment separation.
2. **Identity and authorization:** Cognito integration, sessions, role grants, Buyer/Seller profile, Admin BFF, route guards, object-scope tests and RLS integration tests.
3. **Catalogue and Seller operations:** Seller onboarding/document quarantine, moderation, listing/offer/SKU, inventory and search projection.
4. **Commerce core:** cart, quote snapshot, price calculator, MOQ/order multiple, atomic all-Seller stock reservation, parent order and Seller PO workflows. Use deterministic test price/tax/delivery adapters.
5. **Financial core in simulation:** payment state machine, provider adapter mock, durable webhook inbox, idempotency, ledger, reconciliation, refund and payout simulators. Do not enable live financial flags.
6. **Fulfilment and support:** shipment/carrier adapter, OBD evidence, exceptions/cases, replacement workflow, Agora adapter, notifications.
7. **Admin and reports:** read models, Finance queues, maker/checker, metrics, masked exports and audit views.
8. **Hardening:** concurrency, replay, penetration/security, load, restore/DR, provider sandbox certification, runbooks and go-live evidence.

Do not implement every screen first and connect APIs later. Each vertical slice is complete only when UI, API, authorization, database transaction, audit/event effects, loading/error/empty states and automated tests work together.

## 20.10 Definition of Done for every feature

A feature is not complete because its happy-path UI works. The pull request is complete only when all applicable criteria pass:

- DTO validation, authentication and server-side object authorization exist; negative cross-user and cross-Seller tests pass.
- Domain state changes use transition guards and optimistic/aggregate versioning; no controller writes state columns directly.
- Database migration is committed, reversible or has a documented forward-fix/restore plan; no production schema synchronization.
- Mutations are idempotent; uncertain external outcomes are represented as `UNKNOWN`, reconciled and not blindly resubmitted.
- Financial operations use integer paise, immutable component snapshots and balanced append-only journals with compensating entries.
- Audit, outbox and business-state changes are transactionally consistent where required; consumers are duplicate-safe.
- PII is masked/encrypted; file uploads are quarantined/scanned; secrets stay server-side; logs are redacted.
- Unit tests, integration tests, authorization-negative tests and relevant concurrency/replay tests pass in CI.
- User-visible loading, empty, permission-denied, conflict, retry, offline and provider-outage states are implemented.
- Metrics, logs, alarms and an owner/runbook exist for production-relevant workflows.

For money, auth, tenant isolation, inventory, payment, refund, payout, webhook and OBD modules, test the negative and adversarial paths as first-class requirements. Do not count only line coverage; require transition/branch coverage and explicit abuse-case tests.

## 20.11 Solo-developer risk controls and operational simplification

- Keep one deployable backend codebase and one PostgreSQL source of truth. Do not introduce microservices, Kafka, Kubernetes, separate finance services or multi-region active-active for launch without evidence.
- Use managed AWS services and provider adapters; isolate risky provider code from business logic.
- Prefer a small number of well-defined worker processes and queues. Every financial queue gets an alarm, DLQ owner and replay runbook.
- Automate migration, OpenAPI generation, schema compatibility, lint, tests, scans, image build and deployment. Do not rely on manual production SQL.
- Add feature flags for optional/integration features; a provider outage must not take down unrelated browsing or Admin functions.
- Use backup/PITR plus quarterly restore rehearsal. A successful backup job alone is not recovery evidence.
- Keep a production runbook for payment unknown, duplicate payment, refund unknown, payout unknown, OBD refusal, data breach, document malware, database outage, queue/DLQ backlog and rollback.

## 20.12 What is decided now and what is not an engineering guess

**Decided for development now:** architecture pattern, language/runtime, TypeORM migration workflow, API style, identity provider integration pattern, mobile/Admin ingress separation, security guard chain, RLS model, event/outbox pattern, provider adapter interfaces, local/test profiles, test stack and build order are fixed by this v1.3 baseline. The developer may implement them without another client preference round.

**Must remain configurable and disabled for live use until evidence exists:** seller-of-record/principal-agent model, invoice issuer, GST/HSN/place-of-supply/TCS/credit-note treatment, actual pricing/markup approval and rounding, refund/freight allocation, payout eligibility and cooling period, parent-order cap/provider account limits, provider webhook/idempotency semantics, OBD coverage/evidence and Agora recording/privacy. These are legal, Finance, contract or provider facts; choosing them in code without evidence would create avoidable financial and legal exposure.

The developer may complete all of these domains using mocks, deterministic fixtures and sandbox credentials. The application MUST reject live operation with a clear server-side `FEATURE_NOT_ENABLED` / `DECISION_GATE_BLOCKED` response until the gate is evidenced. Never substitute a developer's assumption for a signed decision.

## 20.13 Final readiness statement

**Ready to start development:** YES. This v1.3 baseline removes the need for further architectural preference decisions for the technical build. The implementation can proceed end-to-end in local, development and provider-sandbox environments.

**Ready to turn on all production functions:** NO. Production release remains conditional on the explicit v1.2/v1.3 security, legal, tax, payment, carrier, privacy, DR and test evidence. “100% working” cannot be certified by a design document; it can only be assessed through implemented controls, independent testing, monitored operation and documented acceptance.

**API security statement:** the platform will not trust a request because it claims to come from the official app or Admin website. It will trust only validated identities and workloads, enforce permissions and object ownership on the server, verify device integrity as an additional risk control, and verify provider signatures for webhooks.

---

# Appendix F. Solo-developer implementation checklist

| Order | Deliverable | Completion evidence |
|---|---|---|
| 1 | Monorepo, CI, local Compose, config validation | Clean install/build/test from a fresh machine; no committed secrets |
| 2 | TypeORM migrations and database roles/RLS | Migration up/down or forward-fix plan; RLS cross-tenant negative suite green |
| 3 | Cognito auth, Admin BFF, guard chain | JWT/session/CSRF/step-up tests; direct browser-to-Admin-API call denied |
| 4 | OpenAPI artifact and generated client types | CI generation, schema validation and compatibility diff pass |
| 5 | Event JSON Schemas, inbox/outbox and DLQ | Producer/consumer compatibility; duplicate/out-of-order replay tests pass |
| 6 | Catalogue, onboarding and inventory | Tenant isolation, upload malware and stock-race suites pass |
| 7 | Quote/pricing/order/PO | Golden pricing tests, expiry/acknowledgement and atomic multi-Seller reservation pass |
| 8 | Payment/ledger/refund/payout simulators | Balanced journal, duplicate/unknown provider and over-refund tests pass |
| 9 | Carrier/OBD, cases and calls | Signed-event simulation, refusal/hold and participant token tests pass |
| 10 | Admin finance/reporting | KPI reconciliation, masking, maker/checker and export tests pass |
| 11 | Production hardening | Pen test, load report, DR restore, provider sandbox certification and on-call runbooks signed |

A checklist row is complete only when a repository commit or CI/test artifact, owner and review date are recorded. A checkbox, screenshot of a UI or manually edited database row is not sufficient evidence.

*End of document - B2B-WM-LLD-001 v1.3*
