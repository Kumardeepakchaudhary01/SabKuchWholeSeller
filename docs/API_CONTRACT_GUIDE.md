# API Contract Guide

## Contract-first rule

The backend owns every API contract. Define/update OpenAPI before changing a route. Generate frontend types/client from the same OpenAPI source. Never maintain handwritten, divergent request/response types in mobile and Admin apps.

## API conventions

- Base path: `/api/v1`.
- JSON camelCase fields; PostgreSQL uses snake_case.
- Internal IDs: UUIDv7; provider IDs are stored separately.
- UTC timestamps use ISO-8601 with `Z`.
- Money is integer paise plus `currencyCode: "INR"`; do not send floats.
- Cursor-based pagination for mutable/high-volume queues. Offset pagination is not used for financial or operational queues.
- Buyer/Seller page size default is 25 and maximum is 100. Admin page size default is 50 and maximum is 200. Values may be configured only within those maxima. See `docs/DECISION_LOG.md` CONF-05.
- `If-Match`/version fields for conflict-sensitive updates where appropriate.
- All mutation routes declare auth, permission, object scope, idempotency, audit class, rate limit and state transition.

## Client authority limits

Clients may submit identifiers and intent: offer/SKU references, quantity, address reference, eligible coupon reference and quote version. Clients must not submit authoritative unit price, markup, tax, delivery charge, platform fee, discount amount, total, payment captured state, OBD accepted state, Seller payable or payout paid state.

## Idempotency

Use `Idempotency-Key` on retriable mutation routes. The key is a canonical UUIDv4 or UUIDv7 string; reject malformed keys and keys longer than 64 characters (LLD v1.3 §9.9). Scope it by authenticated principal + operation + tenant/resource context. Persist canonical request hash, state, response/resource reference, correlation ID and retention metadata. Same key + same request returns original result; same key + different request returns 409. `UNKNOWN` provider outcomes must be fetched/reconciled before retry. Retention duration remains an assumption pending Finance/Security confirmation.

## Errors

Use stable machine-readable codes. Minimum HTTP semantics:
- `400` invalid schema/format.
- `401` unauthenticated/invalid credentials.
- `403` authenticated but action not permitted.
- `404` inaccessible/unknown resource (avoid ID enumeration).
- `409` state/version/idempotency conflict.
- `422` business/policy rejection.
- `426` unsupported app version.
- `429` rate limited with `Retry-After`.
- `5xx` transient server/provider failure; never convert unknown financial outcomes to failure.

Success responses use `{ data, meta.requestId, meta.serverTime }`.

Public errors use RFC 7807 `application/problem+json`. Required fields are `type`, `title`, `status`, `detail`, `instance`, stable `code`, `errorClass`, `retryable`, `fieldErrors`, `requestId`, `correlationId` and `traceId`. Also return `X-Request-Id` and `X-Correlation-Id`. Include `Retry-After` when rate-limited. Never leak SQL, stack traces, provider secrets or internal infrastructure. See `docs/DECISION_LOG.md` CONF-09.

## Canonical public routes

Use one path per operation. Canonical names:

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

Do not publish aliases such as `/payment-attempts`, `/seller/pos`, `/seller/purchase-orders`, bare `/webhooks/razorpay`, bare `/webhooks/razorpayx`, `/webhooks/delivery/{provider}` or `/webhooks/av/{provider}`. Seller PO lists return only `SENT_TO_SELLER` or later. Payment attempts remain internal child records. The starter OpenAPI file remains partial; full route coverage is P-18. See `docs/DECISION_LOG.md` CONF-04.

## Buyer and Seller profile routes

Canonical M6 profile routes:

- `GET /api/v1/buyers/me`
- `PATCH /api/v1/buyers/me`
- `GET /api/v1/sellers/me`
- `PATCH /api/v1/sellers/me`

These routes derive ownership from the authenticated principal. They do not accept `userId`, `buyerId`, `sellerId` or tenant identifiers from the client. Buyer routes require an active `BUYER` role. Seller profile routes require an active `SELLER` role, an approved Seller grant, and a lifecycle that is not `BLOCKED` or `SUSPENDED`.

## M8 onboarding, upload and Admin review routes

Pending Sellers with an active Seller grant may call only:

- `GET/PATCH /api/v1/sellers/me/onboarding`
- `POST /api/v1/sellers/me/onboarding/submit`
- `POST /api/v1/sellers/me/bank-change-requests`
- `POST /api/v1/uploads`
- `POST /api/v1/uploads/{uploadId}/complete`
- `GET /api/v1/uploads/{uploadId}`

These routes do not require `activeRole=SELLER`. `GET/PATCH /api/v1/sellers/me` remain fail-closed until the Seller grant is approved. See ADR-M8-001.

A blocked or suspended Seller loses operational Seller access even if the historical grant remains `APPROVED`. `GET /api/v1/me` returns `sellerLifecycleState` and `sellerOperationalAccess`. `GET /api/v1/sellers/me/onboarding` returns the current lifecycle, including `BLOCKED`. Unblock is not implemented. See ADR-M8-003.

`POST /api/v1/uploads` accepts optional `replacesDocumentId` for a same-Seller, same-category replacement. The original document stays recorded. Only a CLEAN replacement can become ACTIVE evidence. Submit validates currently applicable ACTIVE CLEAN evidence, not every historical row. See ADR-M8-002.

Admin review routes, named because the LLD listed capabilities rather than paths:

- `GET /api/v1/admin/sellers`
- `GET /api/v1/admin/sellers/{sellerId}`
- `POST /api/v1/admin/sellers/{sellerId}/review/start`
- `POST /api/v1/admin/sellers/{sellerId}/review/approve`
- `POST /api/v1/admin/sellers/{sellerId}/review/reject`
- `POST /api/v1/admin/sellers/{sellerId}/review/request-correction`
- `POST /api/v1/admin/sellers/{sellerId}/block`
- `POST /api/v1/admin/documents/{documentId}/view-url`

Ordinary responses mask PAN, GSTIN and bank account numbers. Upload and view URLs are short-lived. `GET` is read-only: an existing profile is returned, and a missing profile returns `404` with code `PROFILE.NOT_PROVISIONED`. Profiles are created only by the authorized role-grant provisioning workflow. `PATCH` requires `Idempotency-Key` and the current `version`, and cannot change Buyer `profileStatus` or Seller `lifecycleState`. Do not publish aliases such as `/buyer/me/profile` or `/seller/me/profile`.

## Admin API boundary

Private Admin routes implemented in M5:

- `GET /api/v1/admin/me`
- `GET /api/v1/admin/navigation`
- `GET /api/v1/admin/overview`

These routes require a valid Admin access token, an active Admin session, `identity_kind=ADMIN` and an `ADMIN` grant. `GET /api/v1/admin/overview` also requires `admin.dashboard.read`. Buyer and Seller tokens are rejected.

The canonical browser path remains Admin browser → Next.js BFF → private NestJS Admin APIs. The Next.js cookie session, CSRF and private workload authentication are not implemented in M5. Admin clients must send `Authorization: Bearer`, `X-Request-Id` and `X-Correlation-Id`. Success responses use `{ data, meta.requestId, meta.serverTime }`. Errors use RFC 7807 problem+json.

Admin list queries, when later list endpoints exist, use cursor pagination with default page size 50 and maximum 200. Sort fields must be allow-listed.

## Webhooks

- Preserve raw bytes before parsing.
- Verify provider signature using the environment/account-specific secret and provider-prescribed algorithm.
- Bind event to expected provider account/environment.
- Deduplicate by `(provider, providerAccountId, providerEventId)`.
- Persist durable inbox record before 2xx acknowledgement.
- Process asynchronously using state/version guards.
- Handle duplicate/out-of-order/late events and fetch provider state when necessary.
- Webhook public endpoints are not authenticated with Cognito; they use provider signature verification.

## Required API contract checklist per route

- operationId and route tag
- request/response schemas and examples
- auth requirements and active role
- permission and object ownership/tenant scope
- app attestation/risk policy if mutation
- validation and stable error codes
- idempotency and concurrency behavior
- audit event and outbox event
- rate limit and payload-size limit
- pagination/sort/filter contract
- logging redaction and observability
- unit, integration, negative authorization and E2E tests
