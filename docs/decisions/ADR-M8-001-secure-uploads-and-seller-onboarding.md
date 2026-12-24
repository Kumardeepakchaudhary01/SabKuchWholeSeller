# ADR-M8-001 — Secure uploads and Seller onboarding backend

**Status:** Accepted  
**Date:** 24 December 2026  
**Decision source:** Approved M8 Stage B plan, subject to the conditions recorded in this ADR.

## Context

M8 implements the backend foundation for secure Seller document uploads and Seller onboarding review. M0–M7 already provide identity, Admin BFF, Buyer/Seller profiles, RLS, audit and outbox. M6 omitted legal name, GST, PAN, bank, address, documents and Admin review.

The following conflicts and pending decisions were recorded in the M8 Stage A audit. They are not silently resolved as legal, tax or provider facts.

### Recorded conflicts

1. **Seller lifecycle names.** LLD §3.3 and §11.4, PRD §5.2, and the M6 physical check constraint use `CORRECTION_REQUESTED`. LLD §19.4 uses `ACTION_REQUIRED` / `RESUBMITTED`. PRD §5.2 and LLD §19.4 also list `EXPIRED`.
2. **Unapproved Seller access versus onboarding.** LLD §3.3 and §3.5, ADR-M4-001 and ADR-M6-001 keep unapproved Seller grants fail-closed for Seller APIs. LLD §3.5 also requires onboarding submit before approval. A `PENDING` Seller cannot currently select the Seller role or call `/sellers/me`.
3. **Required KYC set.** AUTH-06 and DEC-05 leave the mandatory field and document set unapproved. FSSAI is conditional.
4. **File limits and scanner proof.** PRV-07 is pending.
5. **Schema mapping.** LLD §5.2 says Document owns file metadata and storage lifecycle. LLD §8.2 lists `compliance.verification_document` and no `document` schema. LLD §19.6 requires `seller_documents`.
6. **Admin permission matrix.** AUTH-05 sub-roles are pending. M4 currently grants `admin.seller.review` to `ADMIN`. LLD §4.8 also names `seller.read`, `compliance.case.read/update` and `document.view`.
7. **Admin review routes.** LLD names Seller and upload routes. Admin review paths are capability contracts only.
8. **Roadmap Phase 4.** Catalogue, listings, inventory and search are later work and are out of M8.

## Decision

### 1. Lifecycle vocabulary

Implement the physical names already stored by M6 and named by LLD §3.3, LLD §11.4 and PRD §5.2:

```
DRAFT -> SUBMITTED -> UNDER_REVIEW
      -> APPROVED | REJECTED | CORRECTION_REQUESTED
CORRECTION_REQUESTED -> SUBMITTED
APPROVED -> SUSPENDED | BLOCKED | REVERIFICATION_REQUIRED
```

Treat LLD §19.4 `ACTION_REQUIRED` as an alias of `CORRECTION_REQUESTED` and `RESUBMITTED` as an alias of `SUBMITTED`. Do not add those aliases as stored states. Do not add `EXPIRED` automation until document-expiry policy is approved.

### 2. Narrow pending-Seller onboarding authorization exception

Keep these fail-closed:

- `PENDING` Seller grants cannot select the Seller role.
- `GET/PATCH /api/v1/sellers/me` still require an approved Seller grant.
- Catalogue, purchase-order and product permissions remain unavailable until approval.
- `PENDING` is not added to `availableRoles`.

Allow a mobile principal with an active Seller grant, including `PENDING`, to call only:

- `GET/PATCH /api/v1/sellers/me/onboarding`
- `POST /api/v1/sellers/me/onboarding/submit`
- `POST /api/v1/sellers/me/bank-change-requests`
- `POST /api/v1/uploads`
- `POST /api/v1/uploads/{uploadId}/complete`
- `GET /api/v1/uploads/{uploadId}`

Those routes require onboarding or document permissions, ownership of the caller's Seller profile, and an allowed onboarding state. They do not require `activeRole=SELLER`, because a pending Seller cannot switch to that role. Operational `seller.profile.*`, `seller.purchase_order.*` and `seller.product.*` permissions still require `sellerAccessApproved`.

### 3. Schema ownership and module boundaries

| Schema / table | Owner module | Purpose |
|---|---|---|
| `document.upload_session` | Document | Short-lived upload authorization |
| `document.document_object` | Document | File metadata, checksum, scan and storage lifecycle |
| `compliance.verification_case` | Compliance | Seller onboarding review case |
| `compliance.verification_document` | Compliance | Review linkage; maps to LLD `seller_documents` |
| `compliance.compliance_decision` | Compliance | Append-only reviewer decisions |
| `seller.seller_profile` | Seller | Existing lifecycle aggregate |
| `seller.seller_status_history` | Seller | Append-only lifecycle history |
| `seller.seller_onboarding_profile` | Seller | Submitted business, tax and contact fields |
| `seller.seller_beneficiary` | Seller | Encrypted beneficiary versions; payouts do not own capture |

Document owns bytes and storage state. Compliance owns review state. Seller owns onboarding fields and lifecycle. Identity owns grant approval. No module writes another module's tables; cross-module work uses application interfaces.

Admin queue listing may read safe Seller status columns after RBAC. Admin detail, document metadata and view URLs set a verified `app.seller_id` after RBAC. There is no Admin blanket RLS bypass.

### 4. Storage, KMS and scanner adapters

- Object storage, KMS and malware scanning are ports. Domain code does not import AWS SDK types.
- Production architecture remains private S3, KMS envelope encryption, quarantine/clean separation and a real scanner.
- Local/test adapters:
  - in-memory object storage for automated tests;
  - LocalStack S3 when `S3_ENDPOINT` is configured;
  - local AES-256-GCM envelope encryption for local/test;
  - deterministic scanner fixture.
- These adapters follow the production interfaces. They are not production security controls.
- LocalStack S3 access uses Node `fetch` and AWS Signature Version 4 behind the storage port. Adding the AWS SDK was attempted and blocked by a Windows `EPERM` rename failure while Metro was watching workspace `node_modules`. The adapter remains replaceable; domain code still does not import provider SDK types.
- Upload URL TTL is 5 minutes. View URL TTL is 2 minutes. Object keys are generated server-side.
- Scan failure or malware-positive keeps the object quarantined. Unscanned documents cannot be reviewed or treated as verified.
- `DOCUMENT_REVIEW_ENABLED` remains `false`. Local fixture scanning does not mark the production document-review gate passed.

### 5. Onboarding capture without invented verification

- Persist Seller-submitted business, contact, GST, PAN, conditional FSSAI and bank fields.
- Mask PAN, GSTIN and bank account in ordinary responses.
- External verification statuses remain `UNVERIFIED` or `NOT_STARTED`.
- Upload, document review and external verification stay distinct.
- Submit requires the caller's own profile, an allowed state, and currently applicable `ACTIVE` `CLEAN` evidence. Historical failed, rejected or superseded records do not block submission when a valid CLEAN replacement exists. If no applicable CLEAN evidence exists, submit fails closed. This is an engineering completeness check, not an approved legal KYC checklist. See ADR-M8-002.
- FSSAI is stored only when supplied. It is never required for every Seller.
- Bank capture creates an encrypted beneficiary version. It does not verify the account or activate payouts.

### 6. Admin review

Until AUTH-05 is approved, local Admin review uses the existing `ADMIN` role plus these permission codes:

- `admin.seller.review`
- `seller.read`
- `compliance.case.read`
- `compliance.case.update`
- `document.view`

Admin may start review, approve, reject, request correction, block where the lifecycle permits, and issue a short-lived view URL for a `CLEAN` document. Every decision records actor, reason and audit. Approval updates Seller lifecycle and then approves the Seller grant. No fake verification result is written.

Proposed Admin routes, because LLD does not name them:

- `GET /api/v1/admin/sellers`
- `GET /api/v1/admin/sellers/{sellerId}`
- `POST /api/v1/admin/sellers/{sellerId}/review/start`
- `POST /api/v1/admin/sellers/{sellerId}/review/approve`
- `POST /api/v1/admin/sellers/{sellerId}/review/reject`
- `POST /api/v1/admin/sellers/{sellerId}/review/request-correction`
- `POST /api/v1/admin/sellers/{sellerId}/block`
- `POST /api/v1/admin/documents/{documentId}/view-url`

### 7. Provisional local file policy

PRV-07 remains pending. Local/test enforcement uses a labelled provisional allowlist only:

- PDF, JPEG, PNG
- maximum 10 MiB
- magic-byte, declared MIME and extension must agree
- empty files, archives and executables are rejected

This is not an approved production file-limit policy.

## Pending decisions — not invented

| ID | Status | M8 treatment |
|---|---|---|
| AUTH-05 | PENDING | Local ADMIN permission mapping only; no invented sub-role matrix |
| AUTH-06 | PENDING | No universal mandatory KYC field set |
| DEC-05 | PENDING | GST/PAN/bank captured; FSSAI conditional; no invented document mandate |
| PRV-07 | PENDING | Deterministic local scanner and provisional local file limits only |
| PRIV-01 | PENDING | No destructive KYC deletion or retention schedule |
| PAYOUT-03 | PENDING | Beneficiary capture only; no cooling-off or payout activation |

## Consequences

- Pending Sellers can complete onboarding without receiving operational Seller privileges.
- Approved Seller profile APIs remain fail-closed until grant approval.
- Local adapters enable deterministic tests and are documented as simulators.
- Production flags stay disabled. Live GST/PAN/FSSAI/bank verification, live scanning, public buckets and payouts remain off.
- Local M8 acceptance is not production readiness. P-01–P-22 and DEC-01–DEC-03 remain open.
- Catalogue, listings, inventory, search, mobile onboarding UI and Admin review UI remain later work.
