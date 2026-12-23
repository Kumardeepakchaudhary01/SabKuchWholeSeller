# M2/M3 data dictionary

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
