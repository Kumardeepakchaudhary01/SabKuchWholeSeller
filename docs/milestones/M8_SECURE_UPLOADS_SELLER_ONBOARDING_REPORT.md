# M8 — Secure Uploads and Seller Onboarding Backend Report

**Date:** 24 December 2026  
**Status:** COMPLETED for local M8 acceptance criteria after non-destructive document supersession and Seller blocking authorization. Production readiness is not claimed.  
**HEAD:** `050738538743bff5164d1fbe04c62487b2cf4617` on `main`  
**Commit/push:** none

This report does not overwrite M7 evidence. Historical M7 reports and `docs/milestones/m7-native-evidence/` remain unchanged.

## 1. Implementation summary

M8 adds the backend foundation for private Seller document uploads, quarantine/clean storage separation, local file validation and fixture malware scanning, Seller onboarding capture, Admin review, short-lived document view URLs, audit and transactional outbox.

Pending Seller grants remain unable to select the Seller role or call `GET/PATCH /api/v1/sellers/me`. ADR-M8-001 records the narrow exception that lets a `PENDING` Seller complete onboarding and upload only.

Live GST/PAN/FSSAI/bank verification, live scanning, production S3/KMS, payouts and `DOCUMENT_REVIEW_ENABLED` remain disabled. AUTH-05, AUTH-06, DEC-05, PRV-07, PRIV-01 and PAYOUT-03 remain pending.

After the independent M8 review, ADR-M8-002 records the approved recovery rule: a Seller may replace failed, malware-rejected or otherwise unusable evidence for the same category without deleting the historical record. Only a CLEAN replacement becomes ACTIVE evidence.

ADR-M8-003 records Seller blocking authorization. Blocking an approved Seller changes lifecycle to `BLOCKED`, keeps the historical `APPROVED` grant, clears the active Seller role, and denies operational Seller APIs from the current lifecycle. Unblock is not implemented. AUTH-14 remains pending.

## 2. Files created

- `docs/decisions/ADR-M8-001-secure-uploads-and-seller-onboarding.md`
- `docs/decisions/ADR-M8-002-non-destructive-document-supersession.md`
- `docs/decisions/ADR-M8-003-seller-blocking-authorization.md`
- `docs/milestones/M8_SECURE_UPLOADS_SELLER_ONBOARDING_REPORT.md`
- `services/backend/src/common/masking.ts`
- `services/backend/src/infrastructure/database/migrations/1730000000007-SellerOnboardingDocuments.ts`
- `services/backend/src/infrastructure/database/migrations/1730000000008-SellerLifecycleTransitionGuard.ts`
- `services/backend/src/infrastructure/database/migrations/1730000000009-DocumentEvidenceSupersession.ts`
- `services/backend/src/infrastructure/database/repositories/typeorm-compliance.repository.ts`
- `services/backend/src/infrastructure/database/repositories/typeorm-document.repository.ts`
- `services/backend/src/infrastructure/database/repositories/typeorm-seller-onboarding.repository.ts`
- `services/backend/src/infrastructure/database/sql-result.ts`
- `services/backend/src/modules/document/application/document-errors.ts`
- `services/backend/src/modules/document/application/document-upload.use-cases.ts`
- `services/backend/src/modules/document/document.module.ts`
- `services/backend/src/modules/document/domain/document.ports.ts`
- `services/backend/src/modules/document/domain/document.types.ts`
- `services/backend/src/modules/document/domain/document-evidence.ts`
- `services/backend/src/modules/document/domain/document-evidence.spec.ts`
- `services/backend/src/modules/document/domain/file-validation.ts`
- `services/backend/src/modules/document/domain/file-validation.spec.ts`
- `services/backend/src/modules/document/infrastructure/aws-sigv4.ts`
- `services/backend/src/modules/document/infrastructure/fixture-malware-scanner.ts`
- `services/backend/src/modules/document/infrastructure/fixture-malware-scanner.spec.ts`
- `services/backend/src/modules/document/infrastructure/local-kms-envelope.ts`
- `services/backend/src/modules/document/infrastructure/localstack-s3-storage.ts`
- `services/backend/src/modules/document/infrastructure/memory-object-storage.ts`
- `services/backend/src/modules/document/presentation/document.controller.ts`
- `services/backend/src/modules/document/presentation/document.dto.ts`
- `services/backend/src/modules/compliance/application/admin-review.use-cases.ts`
- `services/backend/src/modules/compliance/compliance.module.ts`
- `services/backend/src/modules/compliance/domain/compliance.types.ts`
- `services/backend/src/modules/compliance/presentation/admin-review.controller.ts`
- `services/backend/src/modules/compliance/presentation/admin-review.dto.ts`
- `services/backend/src/modules/seller/application/seller-onboarding.use-cases.ts`
- `services/backend/src/modules/seller/domain/onboarding-lifecycle.ts`
- `services/backend/src/modules/seller/domain/onboarding-lifecycle.spec.ts`
- `services/backend/src/modules/seller/domain/onboarding.types.ts`
- `services/backend/src/modules/seller/presentation/onboarding.dto.ts`
- `services/backend/src/modules/seller/presentation/seller-onboarding.controller.ts`
- `services/backend/src/modules/identity/presentation/permission.guard.spec.ts`
- `services/backend/src/test/integration/m8-onboarding.integration.spec.ts`

## 3. Files modified

M8 backend, contract and documentation updates:

- `.env.example`
- `apps/api/test/api-contract.e2e-spec.ts`
- `apps/api/test/load-local-env.ts`
- `contracts/database/data-dictionary.md`
- `contracts/database/erd.mmd`
- `contracts/database/migration-runbook.md`
- `contracts/database/rls-policies.md`
- `contracts/openapi.yaml`
- `docs/API_CONTRACT_GUIDE.md`
- `docs/DATABASE_DESIGN_GUIDE.md`
- `docs/DECISION_LOG.md`
- `docs/PROJECT_PROGRESS_TRACKER.md`
- `services/backend/src/app.module.ts`
- `services/backend/src/config/app-config.service.ts`
- `services/backend/src/config/env.schema.ts`
- `services/backend/src/config/env.schema.spec.ts`
- `services/backend/src/infrastructure/database/repositories/typeorm-identity.repository.ts`
- `services/backend/src/infrastructure/database/repositories/typeorm-seller-profile.repository.ts`
- `services/backend/src/infrastructure/database/typeorm-options.ts`
- `services/backend/src/infrastructure/database/typeorm-unit-of-work.ts`
- `services/backend/src/infrastructure/database/unit-of-work.ts`
- `services/backend/src/modules/buyer/application/buyer-profile.use-cases.spec.ts`
- `services/backend/src/modules/identity/application/identity-admin.service.ts`
- `services/backend/src/modules/identity/application/identity.use-cases.ts`
- `services/backend/src/modules/identity/application/principal-resolver.service.ts`
- `services/backend/src/modules/identity/domain/identity.ports.ts`
- `services/backend/src/modules/identity/domain/identity.types.ts`
- `services/backend/src/modules/identity/identity.module.ts`
- `services/backend/src/modules/identity/presentation/permission.guard.ts`
- `services/backend/src/modules/profile-provisioning/application/profile-provisioner.service.spec.ts`
- `services/backend/src/modules/seller/application/seller-profile.use-cases.spec.ts`
- `services/backend/src/modules/seller/application/seller-profile.use-cases.ts`
- `services/backend/src/modules/seller/domain/seller.types.ts`
- `services/backend/src/modules/seller/seller.module.ts`
- `services/backend/src/test/integration/migrations.migration.spec.ts`
- `services/backend/src/test/load-local-env.ts`
- `pnpm-lock.yaml` — M7 lockfile entries preserved; unused AWS SDK leftovers from a failed install were removed. No AWS SDK dependency was added.

Uncommitted M7 files remain in the working tree and were not reset, stashed, cleaned or overwritten.

## 4. Database migrations

Migration `SellerOnboardingDocuments1730000000007` creates:

- `seller.seller_onboarding_profile`
- `seller.seller_beneficiary`
- `document.upload_session`
- `document.document_object`
- `compliance.verification_case`
- `compliance.verification_document`
- `compliance.compliance_decision`

It enables FORCE RLS, seeds onboarding/review permissions, and adds `SECURITY DEFINER` `seller.transition_lifecycle` so `sabkuch_api` still cannot directly `UPDATE seller.seller_profile.lifecycle_state`.

Migration `SellerLifecycleTransitionGuard1730000000008` binds lifecycle transitions to `app.seller_id`.

Migration `DocumentEvidenceSupersession1730000000009` adds `evidence_state`, `replaces_document_id` and `superseded_by_document_id`. It keeps FORCE RLS, adds a unique ACTIVE document per Seller and category, and does not delete stored objects.

`pnpm test:migrations`: 1 passed, including empty apply, rollback of the last migration, and re-apply.

## 5. API endpoints implemented

Seller onboarding and uploads, available to an active Seller grant including `PENDING`:

- `GET/PATCH /api/v1/sellers/me/onboarding`
- `POST /api/v1/sellers/me/onboarding/submit`
- `POST /api/v1/sellers/me/bank-change-requests`
- `POST /api/v1/uploads`
- `POST /api/v1/uploads/{uploadId}/complete`
- `GET /api/v1/uploads/{uploadId}`

Admin review:

- `GET /api/v1/admin/sellers`
- `GET /api/v1/admin/sellers/{sellerId}`
- `POST /api/v1/admin/sellers/{sellerId}/review/start`
- `POST /api/v1/admin/sellers/{sellerId}/review/approve`
- `POST /api/v1/admin/sellers/{sellerId}/review/reject`
- `POST /api/v1/admin/sellers/{sellerId}/review/request-correction`
- `POST /api/v1/admin/sellers/{sellerId}/block`
- `POST /api/v1/admin/documents/{documentId}/view-url`

`GET/PATCH /api/v1/sellers/me` remain operational Seller routes. They require an approved grant and a lifecycle that is not `BLOCKED` or `SUSPENDED`. `GET /api/v1/me` returns `sellerLifecycleState` and `sellerOperationalAccess`.

## 6. Upload lifecycle and security controls

1. Seller creates an upload session. The server generates the object key and a 5-minute upload URL.
2. The object lands in quarantine storage.
3. Complete verifies stored bytes, size, checksum, extension, declared MIME and magic bytes.
4. The fixture scanner returns `CLEAN`, `REJECTED` or `FAILED`.
5. Only `CLEAN` objects are copied to the clean prefix.
6. A CLEAN document becomes ACTIVE evidence for its category. A CLEAN same-category replacement supersedes the targeted historical record without deleting or overwriting the original object.
7. Admin view URLs last 2 minutes and are issued only for ACTIVE `CLEAN` documents after RBAC.

Controls include ownership from the principal, unsafe filename rejection, provisional local allowlist PDF/JPEG/PNG and 10 MiB, MIME spoof rejection, malware/scan-fail remaining unclean, cross-Seller 404, FORCE RLS, masked ordinary responses, and no public buckets or permanent URLs.

## 7. Seller onboarding workflow

Stored lifecycle names follow LLD §3.3 / M6:

```
DRAFT -> SUBMITTED -> UNDER_REVIEW
      -> APPROVED | REJECTED | CORRECTION_REQUESTED
CORRECTION_REQUESTED -> SUBMITTED
APPROVED -> SUSPENDED | BLOCKED | REVERIFICATION_REQUIRED
```

LLD §19.4 `ACTION_REQUIRED` / `RESUBMITTED` are aliases only. `EXPIRED` automation is deferred.

Submit requires the caller's own profile, an allowed state, and currently applicable ACTIVE `CLEAN` evidence for every document category that has history. Failed, rejected and superseded historical records do not block submission when a valid CLEAN replacement exists. Submit fails closed when an applicable category has no CLEAN replacement. That is an engineering completeness check, not an approved legal KYC checklist. GST/PAN/FSSAI/bank verification statuses stay `NOT_STARTED` or `UNVERIFIED`. FSSAI is stored only when supplied. Bank capture writes an encrypted beneficiary version and does not activate payouts. See ADR-M8-002.

## 8. Admin review workflow

Until AUTH-05 is approved, local Admin review uses the existing `ADMIN` role plus `admin.seller.review`, `seller.read`, `compliance.case.read`, `compliance.case.update` and `document.view`.

Admin can list the queue, read masked detail, start review, approve, reject, request correction, block where the lifecycle permits, and issue a clean-document view URL. Decisions record actor, reason and audit. Approval updates Seller lifecycle, then approves the Seller grant. Blocking changes lifecycle to `BLOCKED`, preserves the historical approval grant, writes `seller.status_changed` and `seller.blocked`, and clears the active Seller role. Admin detail continues to show `APPROVED`, `BLOCKED`, `SUSPENDED` and the other stored lifecycle states. No fake verification result is written. There is no unblock route.

Admin queue listing uses `app.admin_review`. Detail and document access set a verified `app.seller_id` after RBAC. There is no Admin blanket RLS bypass.

## 9. Tests executed and exact results

Close-out verification on 24 December 2026:

| Command | Result |
|---|---|
| `pnpm --filter @sabkuch/backend test:unit` as part of `pnpm test:unit` | 21 suites, 53 tests passed |
| `pnpm test:migrations` | 1 suite, 1 test passed |
| `pnpm test:integration` | 10 suites, 56 tests passed, including `m8-onboarding.integration.spec.ts` |
| `pnpm test:e2e` | 2 suites, 9 tests passed, including unauthenticated M8 401s |

M8 coverage includes file validation, fixture scanner verdicts, onboarding transitions, pending-Seller permission exception, upload/submit/Admin approve happy path, MIME spoof, malware fixture, scan-fail fixture, unsafe filename, oversized declaration, idempotent replay, unscanned/failed view denial, Buyer upload denial, cross-Seller upload 404, FORCE RLS isolation, audit/outbox rows, malware-rejected replacement, scanner-failed replacement, replacement that also fails scanning, submit after a valid replacement, submit without a valid replacement, inaccessible historical failed documents, intact historical records, duplicate replacement requests, concurrent replacement requests, cross-Seller or category-changing replacement attempts, Admin block of an approved Seller, blocked lifecycle on Seller-facing status APIs, denial of operational Seller APIs after block, denied Seller role reselection, historical grant remaining `APPROVED`, intact account/documents/history, and missing unblock route.

## 10. Regression results

Final local regression on 24 December 2026:

- `pnpm format:check`: passed
- `pnpm lint`: passed
- `pnpm typecheck`: passed
- `pnpm test:unit`: observability 1, design-tokens 7, domain-kernel 8, backend 53, mobile 20, admin-web 9; api unit found no tests and exited 0
- `pnpm test:migrations`: 1 passed
- `pnpm test:integration`: 10 suites, 56 tests passed
- `pnpm test:e2e`: 2 suites, 9 tests passed
- `pnpm secret:scan`: passed

Failed tests: none in the final run.  
Skipped tests: none.

## 11. Known limitations

- AUTH-06 / DEC-05 mandatory KYC set is pending; submit only requires currently applicable evidence categories to have ACTIVE `CLEAN` documents.
- PRV-07 file limits and scanner proof are pending; local tests use a labelled provisional allowlist and fixture scanner.
- PRIV-01 retention/deletion is pending; no destructive KYC deletion exists.
- PAYOUT-03 cooling is pending; beneficiary capture does not activate payouts.
- Approval writes lifecycle and grant in sequence, not one distributed transaction. If grant approval failed after lifecycle commit, operational Seller APIs would still fail closed because the grant would remain `PENDING`.
- LocalStack S3 uses Node `fetch` and SigV4 because adding the AWS SDK failed with Windows `EPERM` while Metro watched `node_modules`.
- OpenAPI remains a partial starter; P-18 full coverage is not claimed.
- Catalogue, listings, inventory, search, mobile onboarding UI and Admin review UI are later work. Future operational `seller.*` permissions already fail closed for a blocked Seller.
- AUTH-14 unblock / reactivation after `BLOCKED` is pending. A blocked Seller stays blocked.

## 12. Simulated versus real integrations

| Concern | M8 local implementation | Production status |
|---|---|---|
| Object storage | In-memory adapter for tests; LocalStack S3 adapter available | Production S3 not enabled |
| KMS | Local AES-256-GCM envelope encryption | Production KMS not enabled |
| Malware scan | Deterministic fixture scanner | Live scanner not enabled |
| GST/PAN/FSSAI/bank verification | Capture only; statuses `UNVERIFIED` / `NOT_STARTED` | Providers not connected |
| Payouts | Not implemented | `PAYOUTS_LIVE_ENABLED=false` |
| Document review gate | Local fixture path only | `DOCUMENT_REVIEW_ENABLED=false` |

Staging and production configuration fail closed if simulator storage, KMS or scanner adapters are selected.

## 13. Remaining blockers

- AUTH-05 Admin sub-role matrix
- AUTH-06 / DEC-05 required compliance fields and documents
- AUTH-14 Seller unblock / reactivation after `BLOCKED`
- PRV-07 scanner operational proof and approved file limits
- PRIV-01 retention and deletion schedule
- PAYOUT-03 beneficiary cooling
- Live Cognito verification
- Production S3, KMS and scanner adapters
- P-01–P-22 and DEC-01–DEC-03

## 14. Production gates still open

Local M8 acceptance is not production readiness. Live commerce, payments, invoices, refunds, payouts, OBD, Agora and document review remain disabled. No production gate is marked passed.

## 15. Git status and current HEAD

- Branch: `main`
- HEAD: `050738538743bff5164d1fbe04c62487b2cf4617`
- Working tree: dirty with preserved M7 changes plus M8 changes
- Commit: none
- Push: none
- Reset/stash/clean/discard: none
- M9: not started

## 16. M8 acceptance criteria

| Criterion | Status |
|---|---|
| Secure Seller document upload APIs | PASS |
| Private storage with quarantine/clean separation | PASS |
| File validation and malware-scan workflow | PASS for local fixture scanning |
| Seller onboarding submission and stored review states | PASS |
| Non-destructive replacement of failed or rejected onboarding documents | PASS |
| Admin review actions with audit | PASS |
| Seller blocking removes operational access without deleting history | PASS |
| Unblock remains unimplemented pending AUTH-14 | PASS |
| Secure short-lived document access | PASS |
| Audit and transactional outbox | PASS |
| Pending Seller onboarding exception without operational Seller access | PASS |
| RLS / cross-Seller isolation | PASS |
| Production flags remain disabled | PASS |
| Pending legal/provider decisions not invented | PASS |
| Live external verification, live scanning, payouts, production storage | DEFERRED |
| Catalogue, listings, inventory, search, onboarding UI | DEFERRED |
| Production readiness / P-01–P-22 | DEFERRED |

**Local M8 acceptance: PASS.**  
**Production readiness: not claimed.**
