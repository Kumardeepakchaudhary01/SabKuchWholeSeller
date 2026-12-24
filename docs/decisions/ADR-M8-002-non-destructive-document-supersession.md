# ADR-M8-002 — Non-destructive onboarding document supersession

**Status:** Accepted  
**Date:** 24 December 2026  
**Decision source:** Approved M8 onboarding recovery decision after the independent M8 security review.  
**Amends:** ADR-M8-001 §5 submit completeness check.

## Context

M8 submit required every stored `document.document_object` row to be `CLEAN`. A malware-rejected or scanner-failed upload therefore blocked Seller onboarding permanently. PRIV-01 still forbids destructive KYC deletion. AUTH-06 and DEC-05 still leave the mandatory legal document checklist unapproved.

The approved recovery rule is non-destructive supersession: a Seller may replace unusable evidence for the same document category without deleting the historical record.

## Decision

### 1. Historical records stay immutable as files

- A failed, rejected, or superseded document remains stored with its original object keys, checksum, scan result, timestamps and audit events.
- Replacement never overwrites, relocates or deletes the original object.
- PRIV-01 remains pending. No retention schedule or destructive deletion is introduced.

### 2. Evidence state

Each `document.document_object` stores:

- `evidence_state`: `INACTIVE`, `ACTIVE` or `SUPERSEDED`
- `replaces_document_id`: the document this upload is intended to replace
- `superseded_by_document_id`: the CLEAN successor, when one exists

Rules:

- A new upload starts `INACTIVE`.
- Only a `CLEAN` document may become `ACTIVE`.
- At most one `ACTIVE` `CLEAN` document may exist per Seller and document category.
- When a replacement becomes `CLEAN`, the targeted historical record becomes `SUPERSEDED` and the replacement becomes `ACTIVE`.
- Failed or rejected replacements stay `INACTIVE` and do not change the current active evidence.

### 3. Replacement API

Replacement reuses the existing upload pipeline:

- `POST /api/v1/uploads` accepts optional `replacesDocumentId`.
- The target document must belong to the caller's Seller and must use the same `documentType`.
- Cross-Seller replacement returns `404`.
- Category changes are rejected.
- If the Seller already has a document of that category, a new upload without `replacesDocumentId` is rejected.
- Replacement is allowed only while onboarding is editable (`DRAFT` or `CORRECTION_REQUESTED`).
- The replacement still uses quarantine, checksum, MIME, magic-byte, size and scan checks.
- `Idempotency-Key` remains required. Repeated complete calls remain idempotent.
- Concurrent CLEAN replacements of the same target are serialized. The first successful CLEAN replacement supersedes the target. Later attempts against an already superseded target fail closed.

### 4. Submission

Submit no longer requires every historical document row to be `CLEAN`.

Submit requires:

- the caller's own profile and an allowed lifecycle state;
- at least one `ACTIVE` `CLEAN` evidence record;
- every document category that has any historical record to have exactly one `ACTIVE` `CLEAN` replacement or original.

Failed, rejected and superseded historical records do not block submission when a valid CLEAN active record exists for that category. This remains an engineering completeness check, not an approved legal KYC checklist.

Only `ACTIVE` `CLEAN` documents are attached to the verification case.

### 5. Reviewer access

Admin view URLs remain CLEAN-only. Failed, rejected, inactive and superseded documents are not review evidence and cannot receive a view URL.

## Consequences

- Sellers can recover from a failed or malware-rejected upload without deleting history.
- Unclean documents stay inaccessible to Admin reviewers.
- AUTH-06, DEC-05, PRV-07 and PRIV-01 remain pending.
- Production flags stay disabled. Local M8 acceptance is not production readiness.
