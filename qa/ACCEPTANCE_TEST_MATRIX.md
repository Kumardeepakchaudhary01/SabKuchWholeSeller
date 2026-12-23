# SabKuch Acceptance Test Matrix — Initial Critical Set

| ID | Area | Scenario | Expected result | Priority |
|---|---|---|---|---|
| AUTH-001 | Authentication | Expired/invalid JWT | 401; no protected data returned | P0 |
| AUTH-002 | Role | User changes active role without backend grant | Denied; no Seller/Admin capability | P0 |
| AUTH-003 | Authorization | Buyer A requests Buyer B order | Denied without resource enumeration | P0 |
| AUTH-004 | Tenant isolation | Seller A requests Seller B PO/stock | Denied; RLS also blocks | P0 |
| ADMIN-001 | Admin | Browser attempts direct private Admin API call | Denied; BFF/private workload proof required | P0 |
| ADMIN-002 | Maker/checker | Same user prepares and approves payout | Rejected server-side | P0 |
| FILE-001 | Upload | Malware/invalid MIME/oversized file | Quarantined/rejected; reviewer cannot access | P0 |
| CAT-001 | Catalogue | Blocked listing remains in stale search projection | Checkout rejects it using DB source of truth | P0 |
| INV-001 | Inventory | Two buyers reserve final unit concurrently | Exactly one reservation succeeds | P0 |
| INV-002 | Inventory | Multi-Seller reservation partially fails | Entire reservation transaction rolls back | P0 |
| QUOTE-001 | Quote | Quote expired before payment | Recalculate; require acknowledgement if values changed | P0 |
| PRICE-001 | Pricing | Seller ₹100, markup ₹5, no extras | Buyer ₹105; seller base ₹100; platform margin ₹5 | P0 |
| ORDER-001 | Checkout | Duplicate checkout same idempotency key/body | Same parent order returned; no duplicate reservation | P0 |
| ORDER-002 | Checkout | Same idempotency key, changed body | 409 conflict | P0 |
| PAY-001 | Payment | Client reports payment success but provider does not | Never mark captured; verify with provider | P0 |
| PAY-002 | Payment | Provider request times out after submission | `UNKNOWN`; reconcile before another attempt | P0 |
| PAY-003 | Webhook | Duplicate captured webhook | One transition and one balanced journal allocation | P0 |
| LEDGER-001 | Ledger | Captured payment posts entries | Debits equal credits per currency; exactly once | P0 |
| REF-001 | Refund | Refund submitted twice | One refund effect; duplicate returns original reference | P0 |
| REF-002 | Refund | Partial/full refund exceeds refundable balance | Rejected under lock | P0 |
| PAYOUT-001 | Payout | Beneficiary is pending/unverified/held | Payout blocked | P0 |
| PAYOUT-002 | Payout | Payout provider timeout | `UNKNOWN`; no blind resubmission | P0 |
| OBD-001 | OBD | Client/Admin manually attempts accepted state | Rejected; signed carrier evidence required | P0 |
| OBD-002 | OBD | Refusal/missing OTP evidence | Case and payable hold; not completed delivery | P0 |
| CALL-001 | Calls | Unauthorized user requests Agora token | Denied | P1 |
| NOTIF-001 | Notifications | SMS/push delivery fails | Business order/payment state unchanged | P1 |
| DB-001 | RLS | Pooled connection reused after tenant transaction | No previous tenant context leaks | P0 |
| OBS-001 | Logging | Test secrets/OTP/PII appear in logs | CI redaction scan fails | P0 |
| DR-001 | Recovery | Restore latest backup into isolated environment | Data integrity checked; measured RPO/RTO recorded | P0 |
