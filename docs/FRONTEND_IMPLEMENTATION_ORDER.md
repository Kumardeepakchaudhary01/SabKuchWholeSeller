# Frontend Implementation Order

## When to start frontend work

Do not build the entire frontend only after every backend feature is finished. Equally, do not create every screen against guessed API responses. Start frontend foundation early, then implement each screen once its backend contract is stable.

## Stage A — UI foundation (after Phase 0, while backend foundation is underway)

- Add shared design tokens from `FRONTEND_DESIGN_SYSTEM.md`.
- Build navigation shells and reusable primitives only: buttons, inputs, cards, status badges, empty/loading/error states, product-card skeleton, price breakdown and data table.
- Use local mock data only for visual scaffolding; mark it clearly as fixture data.
- Confirm mobile layout on small Android/iOS dimensions and Admin layout on laptop/desktop widths.

## Stage B — Authentication and application shells

Wait for the identity API contract and auth backend to stabilize. Build:
- Mobile sign-in/OTP/session screens.
- Backend-driven Buyer/Seller role selection and navigation.
- Admin BFF login/session/permission-aware shell.

Never use a client-only role or route guard as authorization.

## Stage C — Buyer app, in dependency order

1. Guest catalogue home/categories/search/product details (after catalogue APIs).
2. Buyer profile/business profile/address book (after profile APIs).
3. Cart and quantity/MOQ controls (after cart/offer APIs).
4. Quote review and expiry/change acknowledgement (after quote API).
5. Checkout/payment pending/success/failure/unknown screens (after order/payment API contract; use sandbox/mock).
6. Order history, PO-derived fulfillment view, tracking and OBD evidence status.
7. Call request and eligible complaint/replacement case journey.

## Stage D — Seller app

1. Onboarding steps and document upload/status.
2. Admin verification result and correction request.
3. Catalogue/listings/offers/SKU editor.
4. Inventory and stock adjustment with conflict handling.
5. Seller PO list/detail, accept/reject, packing and dispatch.
6. Shipment status and exception handling.
7. Seller payable/payout history with masked beneficiary details.

## Stage E — Admin portal

1. Login/BFF/session, MFA and permission-aware navigation.
2. Overview with honest KPI definitions and operational queues.
3. Buyers and Sellers & Verification, including document review.
4. Products & Catalogue moderation and listing controls.
5. Orders & Fulfilment: parent orders, Seller POs, shipments, OBD evidence and cases.
6. Finance: collections, journals, payables, refunds, payout proposals/approvals and reconciliation breaks.
7. Calls & Support, Reports & Analytics, and Risk, Access & Settings, including audit search and platform operations.

## API integration rule

For each screen: OpenAPI contract → generated client → loading/empty/error/conflict states → backend integration → E2E test. Do not duplicate business logic or calculations in the UI. The UI displays server-calculated price/tax/fee/total and server-owned state.
