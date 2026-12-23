# SabKuch Wholesaler — Project Overview

## 1. Product summary

SabKuch Wholesaler is a B2B wholesale commerce marketplace connecting approved wholesalers/manufacturers with business buyers such as retailers, restaurants and institutions. Buyers discover wholesale products and place bulk orders. Sellers onboard their businesses, manage listings/offers/stock and fulfill seller-specific purchase orders. Internal Admin users operate verification, catalogue governance, orders, fulfilment exceptions, calls, finance, reporting and access controls.

## 2. Applications

| Surface | Technology | Users | Primary responsibility |
|---|---|---|---|
| Shared mobile app | React Native + TypeScript | Guest, Buyer, Seller | Catalogue, search, business profile, checkout, orders, Seller onboarding, catalogue/stock, Seller POs, tracking, calls and notifications. |
| Admin web portal | Next.js + TypeScript | Internal Admin roles | Seller verification, moderation, fulfilment, support, finance maker/checker, audit, reports and platform settings. |
| Backend | NestJS + TypeScript modular monolith | Mobile, Admin BFF, providers | Authentication mapping, authorization, domain workflows, REST APIs and commands. |
| Workers | Same backend codebase, separately deployed processes | Internal | Outbox, webhooks, reconciliation, search, documents, notifications and scheduled jobs. |

Buyer and Seller are role contexts in one mobile app, not separate applications. The client-side role switch is a navigation choice only; the backend must verify the current role grant and object access on every protected request.

## 3. Business workflow summary

1. Guest browses public approved catalogue.
2. Buyer authenticates, completes required business profile and adds a delivery address.
3. Approved Sellers submit listings/offers and maintain stock.
4. Buyer builds a multi-Seller cart. Server calculates a time-limited quote, validates MOQ/order multiples, tax configuration, serviceability, price rules and stock.
5. Checkout atomically reserves all required inventory or none.
6. One parent Buyer order is created with Seller-specific POs and fulfilment objects.
7. Buyer payment is verified server-side through the payment provider. Client callback is never proof of capture.
8. Sellers accept/pack/dispatch their POs using shipment-scoped buyer information.
9. Delivery uses mandatory OBD where the carrier supports the contracted PIN/category. Backend accepts delivery only with validated signed carrier evidence and OTP verification reference/outcome.
10. Complaints, replacements, refunds, payables, payouts, calls, reporting and reconciliation are controlled workflows with audit evidence.

## 4. Important business constraints

- Multi-Seller cart creates one parent order and Seller-specific POs/shipments.
- Seller list price and platform markup are separate. Seller cannot set buyer-facing price directly.
- Example without tax/fees/delivery/discount: seller list ₹100 + approved markup ₹5 = buyer item price ₹105; seller payable base ₹100; platform margin ₹5.
- Seller payable is a liability, not platform profit. Platform margin is a ledger concept, not an automatic per-order transfer to an Admin employee bank account.
- INR-only launch; money uses integer paise/decimal-safe arithmetic. Never use floating point for money.
- Proposed parent-order payable cap is ₹15,00,000 inclusive of tax, delivery and platform fees after discounts; the legal/provider gate in the LLD must still be satisfied before live activation.
- General self-service returns, wallet/BNPL, international payments, warehouse/WMS, and Razorpay Route split settlement are not launch scope unless explicitly changed through a decision record.

## 5. Engineering boundaries

- PostgreSQL is the transactional source of truth.
- Redis is cache/rate counters/ephemeral coordination only; it is not financial, inventory or order truth.
- Meilisearch is a rebuildable projection; it is not the source of product publication or checkout eligibility.
- Provider calls are isolated behind ports/adapters.
- External calls do not run inside open database transactions.
- Every retriable mutation is idempotent. Unknown provider outcomes are represented as `UNKNOWN`, reconciled, and never blindly retried.
- Audit, outbox and business state must be transactionally consistent where required.

## 6. Definition of project success

A production-grade result means critical user journeys work end-to-end; financial and inventory invariants hold under concurrency and retries; tenant isolation is proven; integrations are certified; alerts and recovery procedures work; and test/security/release evidence is retained. It does not mean “100% secure” or bug-free can be promised.
