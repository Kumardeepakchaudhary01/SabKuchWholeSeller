# SabKuch Wholesaler — Cursor Starter Pack

**Purpose:** Give Cursor a concise, consistent source of truth before it generates or changes application code.

## Start here

1. Open the extracted `SabKuch_Cursor_Starter_Pack` folder as the Cursor workspace (or copy its contents into the project root before implementation begins).
2. Keep `.cursor/rules/` at the workspace root. Cursor should load these project rules automatically.
3. Read `docs/PROJECT_OVERVIEW.md`, `docs/TECHNICAL_DECISIONS.md`, and `docs/IMPLEMENTATION_ROADMAP.md`.
4. Treat `docs/FINAL_LLD_v1.3.md` as the authoritative technical design and `docs/PRODUCT_REQUIREMENTS_v1.0.md` as the detailed feature source. Where they disagree, use the LLD for architecture/security/engineering constraints and the functional specification for product behavior; record material conflicts rather than silently choosing.
5. Implement only one roadmap milestone or vertical slice at a time. Do not ask Cursor to build the entire platform in one prompt.
6. Before coding a feature, give Cursor `docs/FEATURE_TASK_TEMPLATE.md`, the relevant feature requirements, relevant LLD sections, and the relevant API/database contracts.
7. Update contracts and tests in the same change as the implementation. Never leave the docs describing a different behavior from the code.

## Source-of-truth precedence

1. Security, financial, privacy and release invariants in `docs/FINAL_LLD_v1.3.md`.
2. Explicit product requirements in `docs/PRODUCT_REQUIREMENTS_v1.0.md`.
3. Engineering defaults in `docs/TECHNICAL_DECISIONS.md` and `docs/CODING_STANDARDS.md`.
4. Executable contracts under `contracts/`.
5. Implementation details in code.

A code shortcut must never override a higher-level security or financial invariant. A later approved decision must be recorded in `docs/decisions/` (create the directory when first needed) and reflected in the relevant contract.

## Files included

### Core project context
- `docs/PROJECT_OVERVIEW.md` — product, users, application boundaries and scope.
- `docs/PRODUCT_REQUIREMENTS_v1.0.md` — full functional specification supplied for the project.
- `docs/FINAL_LLD_v1.3.md` — full 98-page-equivalent Markdown LLD source.
- `docs/TECHNICAL_DECISIONS.md` — technical defaults and do-not-invent rules.
- `docs/IMPLEMENTATION_ROADMAP.md` — recommended sequence from foundation through launch.
- `docs/FRONTEND_DESIGN_SYSTEM.md` — palette, typography, spacing, components and UX behavior.
- `docs/API_CONTRACT_GUIDE.md` — API-first workflow and conventions.
- `docs/DATABASE_DESIGN_GUIDE.md` — physical schema/migration implementation rules.
- `docs/SECURITY_IMPLEMENTATION.md` — practical security controls and threat-driven checks.
- `docs/CODING_STANDARDS.md` — production-oriented separation of concerns.
- `docs/TESTING_AND_RELEASE_PLAN.md` — test levels, evidence and release gates.
- `docs/INTEGRATION_CONTRACTS.md` — provider adapter contracts and sandbox strategy.
- `docs/FEATURE_TASK_TEMPLATE.md` — prompt template for one feature at a time.
- `docs/DECISION_LOG.md` — confirmed, provisional and pending decisions.
- `docs/PROJECT_PROGRESS_TRACKER.md` — milestone status from actual evidence.
- `docs/decisions/` — accepted ADRs, including LLD reconciliation.

### Cursor project rules
`.cursor/rules/*.mdc` establish persistent project instructions. Keep them short, enforceable and consistent with the LLD.

### Executable contract starters
- `contracts/openapi.yaml` — starting OpenAPI document, deliberately marked partial.
- `contracts/events/` — versioned event JSON Schema examples.
- `contracts/database/` — physical schema mapping checklist.
- `contracts/integrations/` — provider capability evidence matrix template.
- `qa/ACCEPTANCE_TEST_MATRIX.md` — initial critical acceptance cases.

## Important status

This pack is a development starting point, not proof that the software is implemented or production-approved. Local, development and provider-sandbox work may proceed. Live payments, invoices, refunds, payouts, OBD dispatch and any legally-sensitive financial behavior remain fail-closed until the LLD's decision and provider evidence gates are met.

Do not put production credentials, private keys, real buyer/seller data, KYC documents or payment secrets in Cursor chat, source control or these documents. Use placeholders and environment secret stores.
