# M2/M3/M8 data dictionary

Physical names follow LLD §8.2. Money is not stored on these foundation tables. Pending tax, markup, provider and retention decisions are not encoded as guessed columns.

## platform.outbox_event

| Column | Type | Null | Notes |
|---|---|---|---|
| event_id | uuid PK | no | UUIDv7 |
| event_type | text | no | Canonical event name |
| schema_version | integer | no | >= 1 |
| occurred_at / recorded_at | timestamptz | no | UTC |
| aggregate_type / aggregate_id / aggregate_version | text / uuid / bigint | no | Flat envelope |
| correlation_id / causation_id | text | causation nullable | Trace |
| tenant_id | uuid | yes | Optional tenant |
| actor_ref / producer | text | no | Envelope |
| payload | jsonb | no | Minimum necessary data |
| payload_hash | text | no | Integrity |
| publish_status | text | no | PENDING, LEASED, PUBLISHED, FAILED |
| publish_attempts | integer | no | >= 0 |
| next_attempt_at | timestamptz | no | Dispatcher schedule |
| lease_owner / lease_expires_at | text / timestamptz | yes | Claim lease |
| published_at / last_error | timestamptz / text | yes | Delivery metadata |
| created_at | timestamptz | no | Insert time |

Indexes: `(publish_status, next_attempt_at)`, `(aggregate_type, aggregate_id, aggregate_version)`.

## platform.idempotency_record

| Column | Type | Null | Notes |
|---|---|---|---|
| idempotency_id | uuid PK | no | UUIDv7 |
| principal / operation / scope / idempotency_key | text | no | Unique together |
| request_hash | text | no | Canonical request hash |
| processing_state | text | no | IN_PROGRESS, SUCCEEDED, FAILED_FINAL, UNKNOWN |
| response_status / resource_ref | integer / text | yes | Safe replay reference; no secrets |
| correlation_id | text | yes | Original request correlation |
| response_body | jsonb | yes | Safe replay body; secrets must not be stored |
| expires_at | timestamptz | no | Retention duration remains IDEM-01 provisional |
| created_at / updated_at | timestamptz | no | UTC |

## platform.consumer_inbox

| Column | Type | Null | Notes |
|---|---|---|---|
| consumer_name / event_id | text / uuid PK | no | Unique consumer delivery |
| payload_hash | text | no | Integrity check |
| processed_at | timestamptz | no | UTC |

Runtime roles receive INSERT/SELECT only.

## platform.feature_flag

| Column | Type | Null | Notes |
|---|---|---|---|
| flag_id | uuid PK | no | UUIDv7-style seed IDs |
| flag_key | text unique | no | Server-side flag name |
| enabled | boolean | no | Default false |
| version | bigint | no | >= 1 |
| owner / reason | text | no | Governance |
| approval_evidence_ref | text | yes | Required before a live flag can be enabled |
| effective_at / created_at / updated_at | timestamptz | no | UTC |

Seeded live flags start disabled: COMMERCE, PAYMENTS, INVOICES, REFUNDS, PAYOUTS, OBD, AGORA, DOCUMENT_REVIEW.

## platform.operation_job

| Column | Type | Null | Notes |
|---|---|---|---|
| job_id | uuid PK | no | UUIDv7 |
| job_type / status | text | no | PENDING, RUNNING, SUCCEEDED, FAILED, CANCELLED |
| payload | jsonb | no | Job input refs |
| attempts | integer | no | >= 0 |
| next_attempt_at / created_at / updated_at | timestamptz | no | UTC |

## audit.audit_event

Append-only. Runtime roles receive INSERT/SELECT only. UPDATE/DELETE are rejected by trigger.

| Column | Type | Null | Notes |
|---|---|---|---|
| audit_event_id | uuid PK | no | UUIDv7 |
| event_type / action / outcome | text | no | Canonical audit action |
| actor_id / actor_role | text | no | Actor or system principal |
| target_type / target_id | text | no | Target |
| tenant_id | uuid | yes | Optional |
| purpose_code / reason_code | text | no | Disclosure purpose |
| before_ref / after_ref | text | yes | Snapshot refs, not plaintext secrets |
| disclosed_field_names | jsonb | no | Field names only |
| source_ip_hash / device_ref | text | yes | Pseudonymous |
| occurred_at | timestamptz | no | UTC |
| request_id / correlation_id / trace_id | text | trace nullable | Trace |
| previous_hash / event_hash | text | previous nullable | Hash chain |
| manifest_id | uuid | yes | Daily manifest |

PII class: audit rows must not store OTP, tokens, PAN, full bank values, raw KYC or full addresses.

## M8 Seller onboarding and documents

Pending AUTH-06, DEC-05, PRV-07, PRIV-01 and PAYOUT-03 are not encoded as guessed legal rules. Verification statuses remain `NOT_STARTED` or `UNVERIFIED` until approved providers exist. Retention/deletion remains PRIV-01 pending; these tables have no destructive KYC deletion workflow.

### seller.seller_onboarding_profile

Owner: Seller. PII: legal name, GSTIN, PAN and addresses are envelope-encrypted. Ordinary APIs return masked GSTIN/PAN only.

| Column | Type | Null | Notes |
|---|---|---|---|
| seller_id | uuid PK | no | FK to seller.seller_profile |
| user_id | uuid unique | no | Owning principal |
| legal_name_* / gstin_* / pan_* / address_* | text | yes | Ciphertext, nonce, tag |
| gstin_masked / pan_masked | text | yes | Display-only masked values |
| gstin_lookup_hash / pan_lookup_hash | text | yes | SHA-256 lookup, not reversible display |
| fssai_number / fssai_expires_on | text / date | yes | Stored only when supplied |
| gst/pan/fssai_verification_status | text | no | NOT_STARTED, UNVERIFIED, PENDING, VERIFIED, FAILED |
| version | integer | no | Optimistic concurrency |
| created_at / updated_at | timestamptz | no | UTC |

### seller.seller_beneficiary

Owner: Seller. Capture only. Payouts do not own this table. PAYOUT-03 cooling remains pending.

| Column | Type | Null | Notes |
|---|---|---|---|
| beneficiary_id | uuid PK | no | UUIDv7 |
| seller_id / user_id | uuid | no | Tenant ownership |
| version_number | integer | no | Unique per Seller |
| account_holder_* / account_number_* | text | no | Envelope-encrypted |
| account_suffix | text | no | Last 4 digits only |
| ifsc / bank_name | text | no | Bank identifiers |
| verification_status | text | no | Starts UNVERIFIED |
| status | text | no | DRAFT or SUPERSEDED |

### document.upload_session

Owner: Document. Short-lived upload authorization. Object keys are generated server-side. Optional `replaces_document_id` targets an existing same-Seller, same-category document for non-destructive replacement.

### document.document_object

Owner: Document. Scan states: PENDING, SCANNING, CLEAN, REJECTED, FAILED. Storage states: QUARANTINED, CLEAN, REJECTED. Evidence states: INACTIVE, ACTIVE, SUPERSEDED. Unscanned or rejected objects cannot be treated as verified. At most one ACTIVE CLEAN document may exist per Seller and document category. Replacement never deletes or overwrites the original object. See ADR-M8-002.

### compliance.verification_case / verification_document / compliance_decision

Owner: Compliance. `verification_document` maps to LLD `seller_documents`. Decisions are append-only.
