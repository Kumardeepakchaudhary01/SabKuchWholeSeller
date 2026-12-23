# Technical Decisions and Non-Negotiable Defaults

This is the concise engineering decision register for Cursor. The full authority is `FINAL_LLD_v1.3.md`.

## Fixed development stack

| Concern | Decision | Constraint |
|---|---|---|
| Architecture | NestJS modular monolith; API and workers from same codebase | No microservices for launch. |
| Language | TypeScript strict mode | Avoid `any` in domain, financial and authorization code. |
| Mobile | React Native + TypeScript | One Buyer/Seller app; backend-authorized active role. |
| Admin | Next.js + TypeScript BFF | Browser never calls private Admin backend routes directly. |
| ORM | TypeORM | Explicit committed migrations; `synchronize: false` outside disposable local tests. |
| Database | PostgreSQL | RLS for Seller-owned tenant data; migrations are the schema source of truth. |
| Cache | Redis | Cache/rate counters/short-lived coordination only. |
| Queue | Transactional outbox + SQS Standard + DLQ | At-least-once delivery; idempotent, version-aware consumers. |
| Search | Meilisearch CE | Private single-node, rebuildable projection; PostgreSQL remains authoritative. |
| Files | Private S3 + quarantine + malware scanner + KMS | No reviewer/Seller download before scan is clean. |
| Edge | API Gateway REST + WAF + Cognito authorizer | Backend repeats authorization and object-scope checks. |
| Deployment | AWS Mumbai (`ap-south-1`) | Separate environment resources and secrets. |
| API | REST JSON `/api/v1`, OpenAPI 3.x | Breaking changes use `/api/v2`; stable error codes. |
| IDs/time | UUIDv7 internal IDs; UTC persistence | Display in Asia/Kolkata by default. |
| Money | INR integer paise (`BIGINT`) | No IEEE floating point; balanced append-only journals. |
| Tests | Jest + Supertest; Playwright; Maestro or Detox | Critical security, finance and state tests run in CI. |
| Observability | Structured redacted logs, request/correlation IDs, traces/metrics, CloudWatch alarms | Never log OTP, tokens, KYC contents, full bank values or payment secrets. |

## Architecture rules

1. Domain logic must not import NestJS, TypeORM, AWS SDK or provider SDK types.
2. Controllers authenticate, validate, dispatch use cases and serialize responses; they do not contain business logic.
3. Use cases orchestrate domain operations. Domain services calculate policies and invariants. Repositories persist aggregates. Adapters implement external ports.
4. No module directly writes another module's tables. Cross-module workflows use application interfaces/domain events.
5. All external I/O uses timeouts, bounded retries, circuit breakers where appropriate, idempotency and reconciliation.
6. Do not add another framework, queue, database, microservice or major dependency without a documented measurable need.
7. Keep a single monorepo and a single deployable backend codebase for launch. API and worker processes may be separate deployment units.

## Decisions that must not be invented in code

These are business/legal/provider facts, not engineering preferences:
- Marketplace-agent versus reseller/principal model; seller-of-record; contracting party; invoice issuer; title/risk and funds-flow responsibility.
- HSN/SAC, GST rates, place of supply, TCS/e-commerce operator treatment, invoice/credit-note/IRN behavior.
- Approved markup scope/type, stacking, rounding, discount funding and refund allocation policy.
- Live Razorpay/RazorpayX account capabilities, limits, idempotency behavior, refund and reconciliation semantics.
- Carrier PIN/category OBD capability, signed evidence payload and refusal/reverse-pickup process.
- Agora production configuration, recording consent and retention.
- Data retention/deletion periods and other privacy/legal obligations.

Implement these with interfaces, configuration, deterministic fixtures and sandbox adapters. Production flags remain disabled until relevant LLD gates are evidenced. Never turn a proposed default into a live financial/legal rule.

## Safe default behavior

- Fail closed when required secrets, provider account identifiers, signature keys, KMS keys, issuer/audience, approved financial decision records or feature flags are missing.
- Never treat a mobile header, CORS, User-Agent, app bundle ID or embedded shared secret as proof of app authenticity.
- Never accept client-provided price, tax, discount amount, shipping charge, total, payment status, delivery state or payable state as authoritative.
- Never directly overwrite a captured payment, accepted OBD event, posted journal or payable.
- Preserve original snapshots and use linked compensating events for correction.
