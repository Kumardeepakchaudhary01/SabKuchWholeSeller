# Decision Log — M0 Scope Lock

**Document ID:** SKW-DEC-LOG-001  
**Date:** 23 December 2026  
**Status:** M0 documentation reconciliation is complete. CONF-01 through CONF-05, CONF-08 and CONF-09 are applied. Unrelated business, legal, tax and provider decisions remain PENDING. This log does not approve those facts.

## 1. Purpose and authority

This log is the M0 decision register required by `docs/IMPLEMENTATION_ROADMAP.md` Phase 0 and the implementation plan milestone M0.

Authority used for this audit:

1. Security, financial, privacy and release invariants in `docs/FINAL_LLD_v1.3.md`.
2. Product behaviour in `docs/PRODUCT_REQUIREMENTS_v1.0.md`, where it does not conflict with the LLD.
3. Engineering defaults in `docs/TECHNICAL_DECISIONS.md` and related guides.
4. Executable starters under `contracts/`.

Rules:

- A documented design is not a signed stakeholder, Legal, Tax, Finance or provider decision.
- `CONFIRMED` means the source documents state the item as a fixed engineering or launch-scope rule and do not mark it pending.
- `PROVISIONAL` means a proposed baseline, engineering default, illustrative example, or LLD assumption that still requires confirmation before production.
- `PENDING` means the source documents explicitly leave the fact unresolved, or two authoritative documents conflict and no ADR has closed the conflict.
- No assumption in this log is a confirmed stakeholder decision.
- Live commerce, payments, invoices, refunds, payouts, OBD and Agora remain fail-closed until the relevant gates are evidenced.

## 2. Status meanings

| Status | Meaning |
|---|---|
| CONFIRMED | Fixed by LLD v1.3 / Functional Spec launch baseline and not marked pending. Safe to implement as an engineering or product-scope rule. |
| PROVISIONAL | Documented proposed baseline or engineering default. May be used for local/sandbox implementation only if labelled and fail-closed for live use. |
| PENDING | Unresolved business, legal, tax, Finance, provider or document conflict. Must not be hardcoded as live truth. |

## 3. M0 requirement audit

Roadmap Phase 0 deliverables and exit criteria:

| M0 ID | Requirement | Finding | Status |
|---|---|---|---|
| M0-01 | Put the starter pack, LLD v1.3 and Functional Feature Specification in the workspace | Present: `docs/FINAL_LLD_v1.3.md`, `docs/PRODUCT_REQUIREMENTS_v1.0.md`, pack docs, contracts, QA matrix, Cursor rules | CONFIRMED |
| M0-02 | Mark one launch scope and explicitly mark exclusions | Launch inclusions/exclusions are stated in LLD §1.3 and Functional Spec §1.3. Extra Functional Spec exclusions are listed in SCOPE-02. | CONFIRMED |
| M0-03 | Create an ADR/decision log for every change to the LLD | Approved reconciliation recorded in `docs/decisions/ADR-M0-001-canonical-lld-reconciliation.md` and this log | CONFIRMED |
| M0-04 | Create environment variable examples; never commit secrets | `.env.example` exists from M1. `.env` is gitignored. Live flags default false. | CONFIRMED |
| M0-05 | Establish coding, API, database, UI and test conventions | Present in coding/API/database/UI/test guides and Cursor rules | CONFIRMED |
| M0-06 | Cursor rules load | `.cursor/rules/*.mdc` present; `00-project-context.mdc` and `04-security.mdc` are always applied | CONFIRMED |
| M0-07 | Authoritative documents are easy to find | `README_FIRST.md` and `PACK_MANIFEST.md` identify the source set | CONFIRMED |
| M0-08 | No contradictory duplicate specs | Post-application search found no remaining live contradictory definitions for CONF-01 through CONF-05, CONF-08 or CONF-09. Withdrawn aliases remain only as prohibition notes or historical quotes. | CONFIRMED |
| M0-09 | Every open business/provider assumption is labelled | DEC-01..DEC-10, P-01..P-22, provider matrix rows and LLD assumptions are labelled in this log | CONFIRMED |

M0 documentation exit criteria are satisfied. Business and provider assumptions remain labelled and pending. Live launch is still blocked by those pending gates.

## 4. Confirmed decisions

These items are fixed for development. They are not production go-live approvals.

| ID | Description | Status | Source | Implementation impact |
|---|---|---|---|---|
| ENG-01 | NestJS TypeScript modular monolith; API and workers from the same codebase; no launch microservices | CONFIRMED | LLD §1.2, §5.1, §20.7; Technical Decisions | One backend codebase; separate process entrypoints later |
| ENG-02 | React Native Buyer/Seller app; Next.js Admin BFF; browser never calls private Admin APIs | CONFIRMED | LLD §1.2, §2.3, §20.7 | Admin browser path is BFF-only |
| ENG-03 | PostgreSQL is the system of record; Redis is cache/rate/ephemeral only; Meilisearch is a rebuildable projection | CONFIRMED | LLD §1.4; Project Overview §5 | Checkout and finance never treat Redis/search as truth |
| ENG-04 | TypeORM explicit migrations; `synchronize: false` in shared/production environments | CONFIRMED | LLD §20.7; Database Design Guide | Schema changes only through committed migrations |
| ENG-05 | Transactional outbox + SQS Standard + DLQ; consumers idempotent and version-aware | CONFIRMED | LLD §1.2, §12.1, §20.7 | No Kafka or second queue for launch |
| ENG-06 | REST JSON `/api/v1`, OpenAPI 3.x; breaking changes use `/api/v2` | CONFIRMED | LLD §9.1, §20.7 | Contract-first API work |
| ENG-07 | Internal IDs UUIDv7; UTC persistence; Asia/Kolkata display default | CONFIRMED | LLD §1.2, §20.7 | No provider IDs as internal primary keys |
| ENG-08 | INR-only launch; money is integer paise; no floating-point money | CONFIRMED | LLD §1.2, §19.3; Project Overview §4 | Ledger and pricing use paise |
| ENG-09 | AWS Mumbai `ap-south-1`; API Gateway REST + WAF + Cognito authorizer | CONFIRMED | LLD §1.2; Technical Decisions | Region and edge pattern fixed |
| ENG-10 | Backend is authoritative for identity, prices, inventory, order, payment, OBD acceptance and payable eligibility | CONFIRMED | LLD §1.4 | Client totals and callbacks are non-authoritative |
| ENG-11 | Client payment callback never proves capture; fulfilment requires verified captured state | CONFIRMED | LLD §1.4, §10.2; Functional Spec §4.5 | Payment verification is server-side |
| ENG-12 | Buyer collection, gateway settlement, Seller payable and Seller payout are separate states | CONFIRMED | LLD §1.4 invariant 7 | Admin/Finance views must not collapse these states |
| ENG-13 | Financial journals are append-only and balanced; corrections use compensating entries | CONFIRMED | LLD §1.4, §19.3 | No update/delete of posted journals |
| ENG-14 | Seller-owned data is tenant-scoped in API authorization and PostgreSQL RLS | CONFIRMED | LLD §1.4, §8.6, §8.12 | Runtime DB roles are not owner/superuser/`BYPASSRLS` |
| ENG-15 | External provider calls stay outside DB transactions and use ports/adapters | CONFIRMED | LLD §1.4, §12.5; Integration Contracts | Domain code must not import provider SDKs |
| ENG-16 | Live feature flags start false and fail closed | CONFIRMED | LLD §20.8 | `COMMERCE_LIVE_ENABLED` and related flags remain false until gates pass |
| SCOPE-01 | Launch includes multi-Seller cart, one parent order, Seller POs/shipments, supplier-direct dispatch, mandatory OBD where supported, controlled complaints/replacements, calls, Admin operations | CONFIRMED | LLD §1.1, §1.3; Functional Spec §1.3 | MVP implementation follows this inclusion list |
| SCOPE-02 | Launch excludes warehouse/WMS, international commerce, foreign currency, BNPL/credit, wallet, RFQ/bidding, general self-service returns, Razorpay Route split settlement, full ERP replacement | CONFIRMED | LLD §1.3; Functional Spec §1.3 | Do not implement these without a later decision record |
| SCOPE-03 | Functional Spec also excludes Seller-to-Buyer direct chat/contact, owned delivery fleet/dark stores, and instant/10-minute delivery promises | CONFIRMED | Functional Spec §1.3 | Additional product exclusions beyond LLD §1.3 |
| SCOPE-04 | One Buyer/Seller mobile app; Admin is a separate provisioned identity | CONFIRMED | Functional Spec §3.1; LLD §3.4 | Role switch is navigation only; backend grant is authoritative |
| PRICE-01 | Server calculates price, markup, tax, delivery, fee, discount and total; client submits references and quantity only | CONFIRMED | LLD §19.2; Functional Spec §4.4; API Contract Guide | Reject or ignore client-supplied commercial totals |
| PRICE-02 | Seller list price and platform markup are separate; Seller cannot set Buyer-facing price | CONFIRMED | Project Overview §4; LLD §19.2 | Seller APIs must not accept Buyer price overrides |
| PRICE-03 | Historical quote/order economics are immutable; later rule changes do not rewrite confirmed orders | CONFIRMED | LLD §19.2 | Corrections use linked adjustment/refund journals |
| FIN-01 | Seller payable is a liability, not platform profit or revenue | CONFIRMED | LLD §19.3; Project Overview §4; Functional Spec §10 | Dashboards must not label Seller payable as profit |
| FIN-02 | Platform margin is a ledger concept, not a per-order transfer to an Admin employee bank account | CONFIRMED | LLD §19.1, §19.3 | No ad hoc Admin bank transfer of margin |
| FIN-03 | GMV, Buyer collection, Seller payable, platform margin and recognised revenue are distinct measures | CONFIRMED | LLD §19.14; Functional Spec §7.6, §10 | Admin Finance UI must keep these measures separate |
| FIN-04 | Net profit is not calculated from marketplace operational data alone | CONFIRMED | Functional Spec DEC-10, §7.6; LLD §19.14 | Label Net Profit “Not configured” until Finance integrates books |
| FIN-05 | Finance Maker and Finance Checker must be different actors for high-risk refund/payout/beneficiary actions | CONFIRMED | LLD §4.2, §10.5; Functional Spec §7.6, §8 | Same-actor approval is rejected server-side |
| COL-01 | Admin collections workspace shows initiated/authorized/captured/failed/pending/unknown/refunded states and never treats a mobile callback as capture | CONFIRMED | Functional Spec §7.6.A; LLD §4.8 | Unknown payments stay visible for reconciliation |
| SETTLE-01 | Razorpay Route automatic split settlement is out of launch scope | CONFIRMED | LLD §1.2, §1.3, DEC-02; Functional Spec §1.2 | Do not implement Route as an implicit dependency |
| PAYOUT-01 | Payout requires eligible payable, verified active beneficiary, no hold, maker/checker, and provider/bank reconciliation; `QUEUED`/`PROCESSING` is not `PAID` | CONFIRMED | LLD §10.5, §11.6, §19.11 | Admin cannot directly mark payable or payout paid |
| REF-01 | Refunds refer to the original captured payment and cannot exceed captured minus successful and pending refunds | CONFIRMED | LLD §10.6, §10.9; Functional Spec §7.6.F | Over-refund is rejected under lock |
| REF-02 | Complaint/case decision is not itself a gateway refund; Finance maker/checker controls refund submission | CONFIRMED | LLD §10.6, §10.9 | Case and refund remain separate records |
| REF-03 | General self-service returns are out of launch scope | CONFIRMED | LLD §1.3; Functional Spec §4.8 | Replacement/complaint path only, under later policy |
| ORD-01 | Multi-Seller cart creates one parent Buyer order and Seller-specific POs/shipments | CONFIRMED | LLD §1.2, §10.1; Functional Spec §1.2, §9.3 | Parent order and PO counts stay distinct |
| ORD-02 | Checkout reservation is atomic all-or-nothing across Seller lines | CONFIRMED | LLD §10.1; Acceptance Matrix INV-002 | Partial reservation must roll back |
| ORD-03 | Order does not own payment state | CONFIRMED | LLD §11.1 | Payment aggregate remains separate |
| OBD-01 | Mandatory OBD is the launch product rule; unsupported PIN/category/item must be blocked or follow an approved exception; silent downgrade to normal delivery is forbidden | CONFIRMED | LLD §10.4, §19.12; Functional Spec DEC-08, §4.6 | Checkout/dispatch fail closed for unsupported serviceability |
| OBD-02 | `DELIVERED_ACCEPTED` requires signed carrier evidence, agent reference and OTP verification reference/outcome; raw OTP is never stored | CONFIRMED | LLD §10.4, §19.12; Functional Spec §4.6 | Client, Seller or Admin cannot set OBD accepted |
| OBD-03 | Refusal or missing OBD evidence creates a case and payable hold; it is not automatic return or Seller payout | CONFIRMED | LLD §10.4, §19.12; Functional Spec §4.6 | Payable eligibility consumes accepted OBD, not capture alone |
| AUTH-01 | Admin roles are least-privilege; UI hiding is not authorization | CONFIRMED | LLD §4.2; Functional Spec §8 | Backend permission checks on every Admin action |
| AUTH-02 | Buyer/Seller contact details stay masked from the other party; full bank/KYC reveal is exceptional and audited | CONFIRMED | Functional Spec §3.3; LLD §4.4–§4.7 | Default Admin/Seller views are masked |
| AUTH-03 | Seller A cannot access Seller B objects; Buyer A cannot access Buyer B objects | CONFIRMED | LLD §1.4; Acceptance Matrix AUTH-003/004 | Object-scope and RLS tests are release-blocking |
| AUTH-07 | M4 uses LLD identity table/route names, access tokens only, DB grants as authority, and local `AUTH_MODE=local` until a test User Pool exists | CONFIRMED | ADR-M4-001; LLD §§3.5, 3.8, 8.9, 20.4 | Do not invent a parallel principals schema or accept ID tokens on APIs |
| AUTH-08 | Application session revocation does not instantly invalidate an already-issued JWT; refresh tokens remain Cognito-managed | CONFIRMED | ADR-M4-001; LLD §3.8 | Logout/suspend/role revoke fail closed on the next API call through session checks |
| AUTH-09 | M5 implements the private NestJS Admin API boundary on M4 auth. The Next.js cookie BFF remains later work. Navigation uses the nine ADMIN-01 labels and existing M4 permission codes only | CONFIRMED | ADR-M5-001; LLD §§4.3, 20.3; ADMIN-01 | Do not invent missing §4.8 permission codes or expose Admin APIs to Buyer/Seller tokens |
| AUTH-10 | M6 stores one Buyer profile and one Seller profile per internal user, sets transaction-local RLS context from the verified principal, and keeps Admin access fail-closed without BYPASSRLS | CONFIRMED | ADR-M6-001; LLD §§8.4, 8.6, 8.12, 9.3, 18.1 | Do not publish `/buyer/me/profile` aliases, accept client tenant IDs, or grant Admin a blanket RLS bypass |
| AUTH-11 | Buyer and Seller profiles are provisioned in the authorized role-grant transaction. `GET /buyers/me` and `GET /sellers/me` are read-only and return `PROFILE.NOT_PROVISIONED` when the profile is missing | CONFIRMED | ADR-M6-001; LLD §§3.2, 3.3, 9.3; M6 architecture correction | Do not create or update profiles as a GET side effect, and do not treat Seller profile creation as Seller approval |
| AUTH-12 | A PENDING Seller grant may call only the documented onboarding, upload and own-document routes. Operational Seller profile, catalogue and purchase-order APIs remain fail-closed until approval | CONFIRMED | ADR-M8-001; LLD §§3.3, 3.5 | Do not add PENDING to availableRoles or treat onboarding access as Seller approval |
| AUTH-13 | A Seller may replace failed, malware-rejected or otherwise unusable onboarding evidence for the same category without deleting the historical record. Only a CLEAN replacement becomes ACTIVE evidence | CONFIRMED | ADR-M8-002 | Do not physically delete KYC objects while PRIV-01 is pending, and do not treat superseded or unclean documents as review evidence |
| AUTH-14 | Seller unblock / reactivation after `BLOCKED` | PENDING | LLD §§3.3, 11.4 define `APPROVED -> BLOCKED` and do not define an unblock transition | Keep the Seller blocked. Do not invent `BLOCKED -> APPROVED` or restore operational access without an approved lifecycle decision |
| PRV-01 | Provider capability is not proven by an API method name; unconfirmed methods stay unavailable | CONFIRMED | Integration Contracts; Provider Capability Matrix | Fail closed rather than silently downgrade required behaviour |
| PRV-02 | Webhooks verify signature on exact raw bytes, persist inbox before ACK, and dedupe provider event identity | CONFIRMED | LLD §9.1, §12.4, §19.5; API Contract Guide | Cognito is not used as webhook authentication |
| ENG-21 | `Idempotency-Key` is a canonical UUIDv4 or UUIDv7 string; malformed keys and keys longer than 64 characters are rejected | CONFIRMED | LLD §9.9; G-18 | OpenAPI and API guide now match this format. Retention duration remains PROVISIONAL under IDEM-01 |
| ENG-22 | Domain event envelope uses flat `aggregateType`, `aggregateId`, `aggregateVersion`, `actorRef`, plus `producer` and `payloadHash` | CONFIRMED | LLD §12.2, Appendix C, §19.7 | Starter event schema now matches the LLD envelope. Nested `aggregate` objects are not used |
| FIN-06 | Refund records remain in the Payments schema at launch unless an ADR formalizes a separate schema owner | CONFIRMED | LLD §5.2, §18.1 | Refund service/package isolation is allowed. Finance still owns ledger posting. Schema split requires an ADR |
| PRICE-09 | Admin markup is the documented platform price component. Any commission distinct from markup is disabled unless separately approved | CONFIRMED | LLD §19.2, §10.5 | Do not implement a separate commission component. Approved markup values remain PENDING under PRICE-07 |
| FIN-07 | GMV is gross Buyer merchandise value and is not final captured collection. Tax, delivery and platform fee are excluded from GMV | CONFIRMED | LLD §19.14 | Admin metrics keep GMV, Buyer collection and platform revenue separate. Discount treatment remains PENDING under METRIC-01 |
| ORD-04 | Seller PO records are persisted with the parent order in `CREATED` and become Seller-visible only at `SENT_TO_SELLER` after verified capture | CONFIRMED | ADR-M0-001; LLD §§10.1–10.3, 19.7 | Do not create a second PO after capture and do not notify Sellers before capture |
| ORD-05 | Parent-order and related aggregate state names use the reconciled machines in LLD §§11 and 19.4 | CONFIRMED | ADR-M0-001 | Do not implement withdrawn aliases such as `PENDING_SELLER`, `READY_FOR_DISPATCH` or `PROVIDER_ORDER_CREATED` |
| API-01 | Canonical public routes use `/orders/{orderId}/payment-intents`, `/sellers/me/purchase-orders/...`, `/webhooks/razorpay/payments`, `/webhooks/razorpayx/payouts`, `/webhooks/carriers/{providerCode}` and `/webhooks/agora` | CONFIRMED | ADR-M0-001; LLD §§9.3, 19.5 | Do not publish aliases |
| API-02 | Buyer/Seller pagination default 25 / max 100; Admin default 50 / max 200; cursor pagination only | CONFIRMED | ADR-M0-001; LLD §§9.1, 19.5 | Offset pagination remains forbidden for financial and operational queues |
| API-03 | Success responses use `{ data, meta }`; errors use RFC 7807 `application/problem+json` | CONFIRMED | ADR-M0-001; LLD §§9.2, 9.8, 19.5, 20.7 | The custom `{ error, meta }` error object is withdrawn |
| ADMIN-01 | Canonical Admin navigation labels are Overview, Buyers, Sellers & Verification, Products & Catalogue, Orders & Fulfilment, Finance, Calls & Support, Reports & Analytics, and Risk, Access & Settings | CONFIRMED | ADR-M0-001; LLD §§4.3, 19.14; Functional Spec §6 | §4.8 capability, permission and audit contracts remain authoritative |

## 5. Provisional decisions

These may guide local and sandbox work. They are not signed production decisions.

| ID | Description | Status | Source | Implementation impact |
|---|---|---|---|---|
| OTP-00 | Passwordless phone OTP is the documented launch authentication pattern; LLD §3.9 still tags it as an assumption | PROVISIONAL | LLD §3.9, §20.12 | Implement the passwordless pattern for development; do not add a password fallback; production Cognito policy remains gated by P-16 |
| ENG-18 | pnpm workspaces as the monorepo package manager | PROVISIONAL | M1 engineering default; LLD requires a lockfile but does not name the manager | Keep `pnpm-lock.yaml`; record an ADR if the manager changes |
| ENG-19 | Node 22, NestJS 11, TypeORM 0.3, PostgreSQL 16 for the current platform | PROVISIONAL | M1 implementation; LLD does not pin versions | Version pins are engineering defaults, not HLD decisions |
| ENG-20 | Local Compose maps PostgreSQL to host port 5433 | PROVISIONAL | M1 local constraint because host 5432 was already occupied | Local-only; shared environments use their own endpoints |
| PRICE-04 | Illustrative ₹100 list + ₹5 markup = ₹105 Buyer price, ₹100 Seller payable, ₹5 platform margin | PROVISIONAL | LLD §19.2; Project Overview §4; Acceptance Matrix PRICE-001 | Use as a golden fixture only; ₹5 is not an approved live markup |
| PRICE-05 | Proposed markup precedence listing > Seller > category > global, non-stacking unless hybrid is approved | PROVISIONAL | LLD §19.2 | Configuration default only; Finance approval still required |
| PRICE-06 | Quote lifetime of 15 minutes | PROVISIONAL | LLD §10.1 | Implement as configuration; confirm before production |
| DEC-02-DESIGN | Launch rails are Razorpay PG collection + RazorpayX payout; Route excluded | PROVISIONAL | LLD DEC-02, §19.1; Functional Spec §1.2 | Design selected; live account capability remains PENDING under DEC-02 / P-03 / P-04 / P-21 |
| DEC-03-DESIGN | Proposed parent-order cap ₹15,00,000 inclusive of tax, delivery and fees after discounts | PROVISIONAL | LLD §1.2, DEC-03; Functional Spec DEC-03 | Enforce as a proposed cap in non-live flows; live activation waits for written provider confirmation |
| LEDGER-01 | Illustrative chart of accounts and ₹105 capture allocation | PROVISIONAL | LLD §19.3 | Use for simulator/tests only; not a legal revenue-recognition conclusion |
| AUTH-04 | Cognito access/refresh lifetimes and Admin step-up policy as specified in LLD §3.8 | PROVISIONAL | LLD §3.8, P-16 | Implement the pattern; production user-pool evidence still pending |
| OTP-01 | OTP TTL, cooldown, attempt counts and related identity timings | PROVISIONAL | LLD §18.3 | Tagged assumptions; do not treat as stakeholder-approved production values |
| IDEM-01 | Idempotency record retention of 7 days | PROVISIONAL | LLD §9.9 | Assumption requiring Finance/Security confirmation |
| SEARCH-01 | Meilisearch 4-hour rebuild target | PROVISIONAL | LLD P-15 | Search SLO evidence still pending; checkout must not depend on search |
| CALL-01 | Default call window after payment and before dispatch; recording off | PROVISIONAL | Functional Spec DEC-09, §4.7; LLD §10.7 | Categories, SLA and reschedule rules remain configurable/pending |
| CAP-01 | Initial capacity figures (~1,000 daily visitors, 100 orders/day, etc.) | PROVISIONAL | LLD §14.1, §19.15; Functional Spec §15.11 | Planning assumptions, not proven capacity |

## 6. Pending decisions requiring stakeholder or provider confirmation

| ID | Description | Status | Source | Implementation impact |
|---|---|---|---|---|
| DEC-01 | Marketplace/agent versus reseller/principal; Seller-of-record; contracting party; invoice issuer; title/risk; funds flow | PENDING | Functional Spec DEC-01, §15.1; LLD §18.2, §19.1, P-01, P-20 | Blocks live checkout, invoice, tax, ledger recognition, margin and funds movement |
| DEC-02 | Live Razorpay PG and RazorpayX account approval, methods, limits, webhooks, refunds, idempotency, settlement and reconciliation | PENDING | Functional Spec DEC-02, §15.2; LLD DEC-02, P-03, P-04, P-21 | Blocks live collection, refund and payout |
| DEC-03 | Written confirmation of the ₹15 lakh inclusive parent-order cap and provider/method limits | PENDING | Functional Spec DEC-03; LLD DEC-03, P-22 | Blocks production quote/order/payment above unverified limits |
| DEC-04 | Whether Buyer GSTIN/business verification is mandatory | PENDING | Functional Spec DEC-04, §15.4 | Collect only minimum data; do not invent mandatory GSTIN |
| DEC-05 | Exact Seller document list by entity type, category licence and validation method | PENDING | Functional Spec DEC-05, §15.5; LLD §18.2 | Onboarding rules stay versioned configuration |
| DEC-06 | Seller verification and listing moderation remain separate; exact publication policy still needs Product/Compliance confirmation | PENDING | Functional Spec DEC-06 | A verified Seller is not automatically allowed to publish every listing |
| DEC-07 | Replacement/complaint window, reasons, evidence, partial replacement, reverse pickup, freight, refund path and SLA | PENDING | Functional Spec DEC-07, §15.7; LLD §19.10 | Do not invent eligibility windows or freight responsibility |
| DEC-08 | Carrier, PIN/category coverage, OBD OTP/evidence payload, refusal and fallback | PENDING | Functional Spec DEC-08, §15.6; LLD P-06 | Unsupported PIN/category remains blocked |
| DEC-09 | Call categories, slot duration, reschedule/no-show rules, retention and consent | PENDING | Functional Spec DEC-09, §15.9; LLD P-07 | Live Agora remains disabled |
| DEC-10 | Accounting model and overhead inputs required before any Net Profit label | PENDING | Functional Spec DEC-10 | Do not display Net Profit as a calculated KPI |
| TAX-01 | Seller-of-record tax map, HSN/SAC, rates, place of supply, inclusive/exclusive presentation, invoice series, IRN/IRP, credit notes | PENDING | LLD §10.8, P-02, P-14; Functional Spec §15.1 | No guessed tax or invoice amounts |
| TAX-02 | Whether GST TCS / ECO obligations apply to the actual funds flow | PENDING | LLD §10.8; Functional Spec §15.1 | Calculate no TCS until approved |
| TAX-03 | Selected IRP/GSP for e-invoicing | PENDING | LLD §10.8 | Invoice adapter stays unconfigured for live use |
| PRICE-07 | Approved markup scope/type, stacking, rounding, discount funding, GST on commission/markup, and whether delivery/tax/discount enter the commission base | PENDING | LLD Remaining Open Decisions; Functional Spec §7.6.D, §15.3 | Pricing engine uses fixtures only until Finance approval |
| PRICE-08 | Shipping charge source, carrier rate rules, insurance, dispatch cut-off, SLA and RTO handling | PENDING | Functional Spec §15.8 | Do not invent delivery charges |
| LEDGER-02 | Approved chart of accounts, recognition date, tax split, credit-note treatment and margin revenue recognition | PENDING | LLD §10.9, §19.3 | Simulator journals only; live posting stays gated |
| PAYOUT-02 | Payable eligibility rule version, cooling/complaint window, withholding and deduction policy | PENDING | LLD §10.5, §19.11 | Do not hardcode commission or tax deductions |
| PAYOUT-03 | Beneficiary-change cooling/hold period | PENDING | LLD G-12, §3.12 | Hold payouts on unverified beneficiary; exact cooling period unconfirmed |
| REF-04 | Refund allocation across Seller payable, margin, tax, delivery and fees; alternate refund method rules | PENDING | LLD §10.9, §19.10; Functional Spec §7.6.F | Use original component snapshots only after policy approval |
| AUTH-05 | Admin role assignment approval matrix and monetary approval thresholds | PENDING | LLD §18.2 | Maker/checker exists; numeric thresholds are not approved |
| AUTH-06 | Required Buyer/Seller compliance fields by entity, category and jurisdiction | PENDING | LLD §18.2 | Progressive profiling; no invented mandatory KYC set |
| PRIV-01 | Privacy notice, lawful bases, retention periods, deletion schedule, grievance/DSAR SLA | PENDING | LLD §3.9, §13.11, P-09 | Destructive erasure stays disabled |
| PRV-03 | SMS provider selection and TRAI DLT entity/header/template evidence | PENDING | LLD §3.11, P-08 | Test/mock SMS only |
| PRV-04 | PCI scope for the actual React Native checkout SDK and data flow | PENDING | LLD P-05 | No SAQ classification asserted |
| PRV-05 | Agora production App ID, region, token policy, webhook and recording decision | PENDING | LLD P-07; Integration Contracts | Mock tokens only |
| PRV-06 | Email/push production credentials, templates and consent | PENDING | Integration Contracts | Local/mock senders only |
| PRV-07 | Malware scanner operational proof and file limits | PENDING | Integration Contracts; LLD §20.8 `DOCUMENT_REVIEW_ENABLED` | Local deterministic scanner only |
| GATE-01 | Authoritative Table C definitions for P-01..P-11 were not supplied; current mapping is an LLD assumption | PENDING | LLD §17.4, Remaining Open Decisions | Keep current gate IDs; reconcile if Table C is supplied |
| GATE-02 | P-10 independent pen test and P-11 operations/DR evidence | PENDING | LLD §17.4 | Production launch blocked |
| GATE-03 | P-12 KMS custody/payout decrypt rehearsal; P-17 production RLS negative suite | PENDING | LLD §17.4 | Live payout and Seller data access blocked |
| OPS-01 | Admin staffing, support hours, escalation, reconciliation owner and approval limits | PENDING | Functional Spec §15.10 | Do not claim operations readiness |
| METRIC-01 | Exact approved GMV metric definition, including discount treatment | PENDING | LLD §19.14 | Display discount treatment explicitly; do not publish a live GMV formula until Finance approves it |
| PRICE-10 | Whether Finance later approves a commission distinct from markup | PENDING | LLD §19.2; Functional Spec §15.3 | Keep distinct commission disabled until a signed Finance decision exists |

## 7. Conflict-resolution pass

Resolution rule used in this pass:

- The first pass closed engineering conflicts where LLD v1.3 was internally consistent.
- The seven remaining LLD-internal contradictions were later approved and applied through ADR-M0-001.
- Business, legal, tax and provider facts remain PENDING even when the engineering treatment is aligned.
- Historical contradiction text in §7.3 is retained as history and is not a live implementation instruction.

### 7.1 Classification and outcome

| ID | Class | Outcome |
|---|---|---|
| CONF-01 | Engineering/specification conflict | RESOLVED — persist-then-activate Seller POs |
| CONF-02 | Engineering/specification conflict | RESOLVED — reconciled parent-order machine |
| CONF-03 | Engineering/specification conflict | RESOLVED — one state vocabulary per aggregate |
| CONF-04 | Engineering/specification conflict | RESOLVED — one public route per operation |
| CONF-05 | Engineering/specification conflict | RESOLVED — surface-specific pagination defaults |
| CONF-06 | Engineering/specification conflict | RESOLVED |
| CONF-07 | Engineering/specification conflict | RESOLVED |
| CONF-08 | Engineering/specification conflict | RESOLVED — Functional Spec / §19.14 labels, with §4.8 contracts retained |
| CONF-09 | Engineering/specification conflict | RESOLVED — RFC 7807 error envelope |
| CONF-10 | Business decision pending, with a specification wording conflict | RESOLVED for engineering treatment; PRICE-10 remains PENDING |
| CONF-11 | Engineering/specification conflict, with a remaining Finance metric approval | RESOLVED for the captured-collection contradiction; METRIC-01 remains PENDING |
| CONF-12 | Engineering/specification conflict | RESOLVED |
| CONF-13 | Engineering/specification conflict | RESOLVED |
| CONF-14 | Engineering/specification conflict | RESOLVED as a false duplicate-authority conflict; OpenAPI completeness remains P-18 |

Count: 14 resolved. CONF-01 through CONF-05, CONF-08 and CONF-09 were accepted on 23 December 2026 through ADR-M0-001.

### 7.2a Approved reconciliation

| ID | Approved definition | Rationale | Affected files |
|---|---|---|---|
| CONF-01 | Persist Seller POs with the parent order in `CREATED`; hide them until verified capture; then `SENT_TO_SELLER` and notify | Preserves allocation snapshots and capture-before-fulfilment | LLD §§10.1–10.3, 12.3, 19.7; Functional Spec §9.3; Database Design Guide |
| CONF-02 | Parent order uses `CREATED` through `COMPLETED`, including `DELIVERED_PENDING_ACCEPTANCE`, `PAYMENT_UNKNOWN` and `CANCEL_REQUESTED`; quote states stay in Checkout | Keeps OBD wait and unknown-payment states without mixing quote ownership | LLD §§11.1, 19.4 |
| CONF-03 | One mapped machine per aggregate, using the more complete existing LLD states | Avoids dual enums while retaining unknown-outcome and maker/checker detail | LLD §§11.2–11.7, 11.10, 19.4 |
| CONF-04 | PaymentIntent and `/sellers/me/purchase-orders` routes, plus provider-specific webhooks | Matches the PaymentIntent aggregate and Seller resource style | LLD §§9.3, 10.2, 19.5, Appendix B; OpenAPI description |
| CONF-05 | Buyer/Seller 25/100; Admin 50/200; cursor pagination | Preserves the Admin operational-queue sizes in §9.1 | LLD §§9.1, 19.5; API Contract Guide |
| CONF-08 | Functional Spec / §19.14 navigation labels, with §4.8 contracts preserved | Product labels include Reports without dropping audit or platform controls | LLD §§4.3, 4.8, 19.14; Functional Spec §6; frontend order |
| CONF-09 | RFC 7807 problem+json errors; `{ data, meta }` success envelope | Completes G-17 without dropping required error fields | LLD §§9.1, 9.2, 9.8, 19.5, 20.7; API Contract Guide; OpenAPI `ProblemDetails` |

### 7.2 Resolved conflicts

| ID | Documents and sections | Resolution | Affected files | Evidence |
|---|---|---|---|---|
| CONF-06 | `contracts/openapi.yaml` Idempotency-Key 16–128; LLD §9.9 UUID max 64; LLD §19.5 does not restate or contradict the format | Use LLD §9.9. Key is canonical UUIDv4 or UUIDv7; reject malformed keys and keys longer than 64 characters | `contracts/openapi.yaml`; `docs/API_CONTRACT_GUIDE.md` | LLD §9.9 Format row; G-18 |
| CONF-07 | Starter schema nested `aggregate`/`actor`; LLD §12.2, Appendix C and §19.7 flat envelope | Use the LLD flat envelope, including §19.7 `producer` and `payloadHash` | `contracts/events/event-envelope.schema.json` | LLD §12.2 example; Appendix C; §19.7 canonical field list |
| CONF-10 | Functional Spec §5.7, §6, §7.6, §7.8, §7.9, §12, §14, §15.3 used “commission” as if it were the launch component; LLD §19.2 disables any commission distinct from markup unless separately approved | Align Functional Spec wording to LLD §19.2. Markup is the documented component. Distinct commission stays disabled. PRICE-07 and PRICE-10 remain PENDING | `docs/PRODUCT_REQUIREMENTS_v1.0.md` | LLD §19.2 last calculation paragraph; LLD §10.5 |
| CONF-11 | Functional Spec §7.1 and §10 defined “Gross captured GMV” as captured amounts; LLD §19.14 says GMV excludes tax/delivery/platform fee and is not final collection | Align Functional Spec metrics to LLD §19.14. Keep Buyer collection separate. METRIC-01 remains PENDING for approved discount treatment | `docs/PRODUCT_REQUIREMENTS_v1.0.md` | LLD §19.14 metric definitions |
| CONF-12 | LLD §5.2 Refund module note; LLD §18.1 assumption 8; Functional Spec §7.6.F Finance refund workbench; Database Design Guide listed refunds under Support | Refund persistence stays in the Payments schema unless an ADR splits it. Finance owns journals, not refund-table ownership | `docs/DATABASE_DESIGN_GUIDE.md` | LLD §5.2; LLD §18.1 item 8 |
| CONF-13 | Functional Spec document purpose cited LLD v1.1; current architecture authority is LLD v1.3 | Update the Functional Spec purpose statement. Remaining product/LLD conflicts stay listed in this log | `docs/PRODUCT_REQUIREMENTS_v1.0.md` | Functional Spec document purpose; LLD document control |
| CONF-14 | Starter OpenAPI omitted later LLD error/request-id details and previously contradicted §9.9 | The starter is intentionally partial and is not a second authority. Idempotency-Key now matches §9.9. ProblemDetails now matches the approved RFC 7807 envelope. Full route coverage remains P-18 | `contracts/openapi.yaml` | OpenAPI starter description; LLD P-18; LLD V-05 |

### 7.3 Former LLD contradictions

The seven items below were approved and applied. They are retained as history, not as open conflicts.

| ID | Documents and sections | Exact contradiction | Implementation impact |
|---|---|---|---|
| CONF-01 | Former contradiction: LLD §10.1 persisted Seller POs with the parent order, while §10.3 previously created them after capture | Resolved by ADR-M0-001: persist in `CREATED`, hide until verified capture, then `SENT_TO_SELLER` and notify | Implement the approved persist-then-activate rule |
| CONF-02 | Former contradiction: §11.1 and §19.4 used different parent-order machines | Resolved by ADR-M0-001: parent order uses `CREATED` through `COMPLETED`, with quote states remaining in Checkout | Implement the reconciled parent-order machine |
| CONF-03 | Former contradiction: related aggregates used two name sets across §§11 and 19.4 | Resolved by ADR-M0-001: one vocabulary per aggregate | Implement the reconciled machines in LLD §§11 and 19.4 |
| CONF-04 | Former contradiction: §9.3 and §19.5 used different public route names | Resolved by ADR-M0-001: payment-intents, `/sellers/me/purchase-orders`, and provider-specific webhooks | Publish only the canonical routes |
| CONF-05 | Former contradiction: §9.1 used 25/100 and 50/200; §19.5 used default 20 | Resolved by ADR-M0-001: Buyer/Seller 25/100; Admin 50/200; cursor pagination | Publish the approved page sizes |
| CONF-08 | Former contradiction: §4.3 and §19.14 used different Admin navigation labels | Resolved by ADR-M0-001: nine Functional Spec / §19.14 labels, with §4.8 contracts retained | Use the canonical navigation labels |
| CONF-09 | Former contradiction: custom `{ error, meta }` versus RFC 7807 problem+json | Resolved by ADR-M0-001: RFC 7807 errors and `{ data, meta }` success | Publish the RFC 7807 envelope |

### 7.4 Remaining contradictions inside the canonical LLD

None of CONF-01 through CONF-05, CONF-08 or CONF-09 remain open after ADR-M0-001. Validation must still search the repository for withdrawn aliases. Unrelated pending business and provider decisions are not LLD contradictions.

### 7.5 Business and provider items that remain PENDING

These are not closed by the conflict-resolution pass: DEC-01..DEC-10, TAX-01..TAX-03, PRICE-07, PRICE-08, PRICE-10, LEDGER-02, PAYOUT-02, PAYOUT-03, REF-04, AUTH-05, AUTH-06, AUTH-14, PRIV-01, PRV-03..PRV-07, GATE-01..GATE-03, OPS-01, METRIC-01, and production gates P-01..P-22.

Implementation impact remains fail-closed: no live checkout, invoice, tax amount, refund allocation, payout, OBD dispatch or provider certification may be inferred from this log.

## 8. Launch scope lock

**In scope for the planned launch build, subject to later gates:** Guest catalogue, Buyer/Seller identity, Seller onboarding, catalogue/stock, multi-Seller cart/quote/checkout, parent order + Seller POs, verified payment capture, supplier-direct fulfilment, mandatory OBD where supported, controlled cases/replacements, packaging calls, Admin operations, ledger/reconciliation simulators, Seller payable/payout controls.

**Out of scope unless a later decision record changes it:** warehouse/WMS, international/foreign currency, BNPL/credit, wallet, RFQ, general self-service returns, Razorpay Route, ERP replacement, Seller-Buyer direct contact, owned fleet/dark stores, instant delivery promises.

**Allowed now:** local, development and provider-sandbox implementation with mocks.

**Not allowed now:** live payments, invoices, refunds, payouts, OBD dispatch, production SMS, or any legally sensitive financial behaviour.

## 9. What this log does not decide

This log does not:

- Choose marketplace-agent or reseller/principal.
- Approve markup, tax, invoice, refund allocation or payout cooling values.
- Certify Razorpay, RazorpayX, carrier, Agora, SMS or scanner capabilities.
- Close PRICE-10, METRIC-01 or any other business, legal, tax or provider decision.
- Authorize M2 or later implementation by itself.
- Treat pending business, legal, tax or provider items as approved because M0 documentation is complete.

A later accepted ADR or explicit LLD correction must update this log, the affected contract, and `docs/PROJECT_PROGRESS_TRACKER.md`.
