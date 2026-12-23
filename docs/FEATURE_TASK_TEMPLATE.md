# Cursor Feature Task Template

Copy this template into a new Cursor Agent task. Fill in the bracketed fields. Keep one task to one vertical slice.

```text
You are working on SabKuch Wholesaler. Before editing, read:
- docs/PROJECT_OVERVIEW.md
- docs/TECHNICAL_DECISIONS.md
- docs/FINAL_LLD_v1.3.md sections: [exact sections]
- docs/PRODUCT_REQUIREMENTS_v1.0.md sections: [exact sections]
- relevant OpenAPI/database/event contract files: [paths]

Feature: [specific feature]
Requirement IDs: [IDs]
User role(s): [Guest/Buyer/Seller/Admin role]
Acceptance criteria:
1. [observable result]
2. [observable result]
3. [negative/security result]

Constraints:
- Preserve existing module boundaries and security invariants.
- Inspect current code before proposing changes.
- First return a short implementation plan naming files/modules, API, DB migration, events, tests and risks. Do not edit yet.
- Do not invent legal, tax, provider or commercial behavior. Use the existing decision gate/configuration/mock when unresolved.
- Backend is authoritative for price, tax, stock, order/payment/OBD/payout state and permissions.
- Keep domain, application, infrastructure and presentation layers separate.
- Update OpenAPI/event schemas/migrations and tests in the same task as the behavior change.
- Add negative authorization, idempotency, concurrency or replay tests where relevant.
- Do not implement unrelated features or rewrite unrelated files.

After the plan is accepted, implement the smallest complete vertical slice. Run formatter, lint, typecheck, unit tests, integration tests and relevant E2E tests. Report exact commands, results, files changed and remaining risks. Never claim tests passed unless they were run.
```
