# Implementation Roadmap — Solo Developer, Production-Oriented

## Guiding strategy

Build the platform as a sequence of **vertical slices**, not by writing the entire backend and then attempting the entire frontend. Backend contracts and domain APIs lead each slice; the frontend starts as soon as the relevant stable contract exists. A thin UI shell and design tokens can be prepared early, but real screens are connected feature-by-feature.

Do not start with payment complexity. First establish secure identity, tenancy, catalogue, inventory and quote foundations. Use payment/provider simulators until the core workflow is correct.

## Phase 0 — Workspace and scope lock

**Deliverables**
- Put this pack, LLD v1.3 and Functional Feature Specification in the workspace.
- Mark one launch scope and explicitly mark exclusions.
- Create an ADR/decision log for every change to the LLD.
- Create environment variable examples; never commit secrets.
- Establish coding, API, database, UI and test conventions.

**Exit criteria**: Cursor rules load; authoritative documents are easy to find; no contradictory duplicate specs; every open business/provider assumption is labeled.

## Phase 1 — Repository, CI and local developer platform

**Implement first**
1. Monorepo and package manager lockfile.
2. Strict TypeScript, lint, formatting, type checking and test runners.
3. Local Compose for PostgreSQL, Redis and local object storage/queue emulators where practical.
4. NestJS app bootstrap, health/readiness endpoints, config validation and structured redacted logging.
5. TypeORM connection, migrations, migration test in CI, database roles and request/correlation IDs.
6. Basic deployment pipelines for non-production environments.

**Exit criteria**: a clean checkout can install, build, run migrations, start services and pass CI. No secrets are committed. Database `synchronize` is disabled.

## Phase 2 — Security foundation and identity

1. Cognito integration and JWT validation (issuer, audience, token use, expiry, algorithm and JWKS rotation).
2. Mobile session lifecycle, refresh rotation/reuse detection and logout/revocation.
3. Admin identity separate from Buyer/Seller; Next.js BFF with server-side token storage, secure HttpOnly cookies and CSRF protection.
4. Active role grant lookup from database; never trust role from client state alone.
5. NestJS guard chain: request context → authentication → session → active role → permission → attestation policy → object scope → DTO validation → use case.
6. PostgreSQL RLS and tenant context with transaction-local settings.
7. Audit-event foundation and security/rate-limit controls.

**Exit criteria**: unauthorized object tests fail closed; Seller A cannot read Seller B; Buyer A cannot read Buyer B; direct browser calls to private Admin backend routes fail; refresh replay revokes the relevant session family.

M4 delivered the backend JWT, principal, RBAC, session and audit foundation. M5 delivered the private NestJS Admin API boundary, Admin identity guard and permission-aware navigation. M6 delivered Buyer/Seller profile foundations and PostgreSQL RLS with transaction-local tenant context. The M6 architecture correction made profile GET read-only and moved profile creation into the authorized role-grant transaction. OTP/refresh reuse, Next.js cookie BFF/CSRF and attestation remain later Phase 2 work.

## Phase 3 — API contracts, database physical design and event foundation

1. Generate and commit OpenAPI 3.x for implemented route groups.
2. Build typed API clients from OpenAPI; frontend does not manually invent DTOs.
3. Create ERD and physical TypeORM migrations for identity, profile, Seller and catalogue domains.
4. Define event envelope, schema versions, outbox/inbox and provider webhook persistence.
5. CI validates OpenAPI diffs, JSON schemas and migration consistency.

**Exit criteria**: one source of truth for every implemented API and event; request/response examples validate; duplicate event IDs are rejected/deduped.

## Phase 4 — Seller onboarding and catalogue backend slice

1. Buyer/Seller profiles and role eligibility.
2. Seller onboarding state machine and Admin review.
3. Secure document upload to quarantine, size/MIME/checksum validation, malware scan and clean storage transition.
4. Listing moderation, products, categories, offers/SKUs and Seller-owned fields.
5. Inventory and append-only stock movements.
6. Search projection through outbox; PostgreSQL remains source of truth.

**Exit criteria**: only approved Sellers and published listings appear; document malware test stays quarantined; object-level and RLS isolation pass.

## Phase 5 — Commerce core backend slice

1. Buyer business profile and delivery addresses.
2. MOQ/order multiples and stock checks.
3. Deterministic pricing/markup service with golden tests and versioned snapshots.
4. Quote creation, expiry and buyer acknowledgement on material recalculation.
5. Atomic all-or-nothing inventory reservation across all Seller lines.
6. Parent order and Seller PO creation under idempotency.
7. State machines, audit and outbox events.

**Exit criteria**: golden ₹100 + ₹5 case passes; final-stock concurrency cannot oversell; quote expiry and duplicate checkout behave correctly; snapshots are immutable after confirmation.

## Phase 6 — Frontend design system and app shells (begin earlier for static scaffolding)

Build these only after Phase 0 design tokens and Phase 2 identity/API patterns are agreed:
1. Shared color/typography/spacing tokens and component primitives.
2. Mobile app navigation shells for Guest, Buyer and Seller, driven by backend role context.
3. Admin portal shell, BFF session handling, permission-aware navigation and responsive data layout.
4. Shared loading, error, empty, offline, retry, permission-denied and skeleton states.

**Important**: Do not wait for the entire backend to finish before touching the frontend. Build each real screen immediately after its API contract and corresponding backend slice are stable. Use generated types and a mock server during UI development.

## Phase 7 — Frontend feature delivery, in this order

For each slice, complete backend → OpenAPI contract → tests → frontend integration → end-to-end test:
1. Authentication, session and role switching.
2. Guest home, categories, search and product detail.
3. Seller onboarding, document centre and verification status.
4. Seller catalogue/listing/offer/stock screens.
5. Buyer business profile and address book.
6. Buyer cart, quote, checkout breakdown and payment status UX.
7. Buyer orders and tracking; Seller POs, accept/reject, packing and dispatch.
8. Admin overview, Sellers/verification, catalogue moderation, orders/fulfilment.
9. Admin finance queues, cases, refunds, payouts, reconciliation and reports.
10. Calls, notifications, settings, access and audit screens.

## Phase 8 — Financial simulation and provider sandbox

1. Payment adapter interface and fake provider.
2. Verified payment attempt lifecycle, `UNKNOWN` state, webhook inbox and reconciliation simulator.
3. Double-entry journal and balanced posting tests.
4. Refund proposal/approval/submission simulator; original payment reference and refundable-balance locking.
5. Seller payable eligibility and payout maker/checker simulator.
6. Razorpay PG and RazorpayX adapters in test mode after contract/account setup is available.

**Exit criteria**: duplicate/out-of-order events, provider timeouts, duplicate refunds and payout unknowns do not produce duplicate financial effects; settlement and payout reports reconcile in test data.

## Phase 9 — Fulfilment, OBD, cases and communications

1. Carrier adapter and mock carrier.
2. Booking, label, tracking and normalized event handling.
3. OBD signed-evidence validation, OTP reference (never raw OTP), refusal and hold behavior.
4. Replacement/complaint cases, SLA timers and Admin decisions.
5. Agora token adapter and participant authorization.
6. Notification outbox and provider adapters.

**Exit criteria**: only supported PIN/category combinations are enabled; refused/missing OBD evidence never releases Seller payable; unauthorized call participants cannot join.

## Phase 10 — Production hardening and go-live

1. Threat model and independent security review/penetration test.
2. Authorization and cross-tenant RLS negative tests.
3. Load/concurrency testing against LLD capacity assumptions.
4. Payment, settlement, payout, refund and ledger reconciliation drill.
5. Backup restore and DR rehearsal; verify RPO/RTO.
6. DLQ replay, provider outage, payment unknown, OBD refusal and incident runbooks.
7. Monitoring/alarms, on-call/escalation, production secrets and key rotation.
8. Legal/tax/Finance/provider evidence and live feature-flag approvals.
9. Controlled canary release, smoke checks, rollback and post-release monitoring.

**Exit criteria**: every P0 gate and all relevant P1 gates in LLD are evidenced; critical tests are green; no unresolved Critical/High security issues without formally approved risk acceptance; operations can restore and reconcile.

## Recommended daily working loop

1. Pick one small, testable feature from the current phase.
2. Read its requirement, LLD section, API contract and database contract.
3. Ask Cursor to inspect the current code and propose a plan before editing.
4. Implement domain/use-case/repository/controller layers separately.
5. Add migration, OpenAPI/event contract and tests in the same change.
6. Run format, lint, typecheck, unit, integration and relevant E2E tests.
7. Review the diff for security, tenant scope, error handling and accidental scope growth.
8. Update roadmap status with commit and test evidence.

## Do not do these

- Do not generate the whole app in one giant prompt.
- Do not build every frontend screen against invented API responses.
- Do not put all business logic in controllers, React components or one service file.
- Do not use TypeORM `synchronize` in shared or production environments.
- Do not activate live payment/tax/payout/OBD assumptions merely because the UI is ready.
- Do not add microservices or infrastructure complexity to make the project appear enterprise-grade.
