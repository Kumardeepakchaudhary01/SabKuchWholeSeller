# Provider Capability and Evidence Matrix

Use one row per provider product/account/environment/capability. Do not mark a capability supported based only on an API method name in documentation.

| Provider/product | Account/environment | Capability | Required payload/event behavior | Limit/region/PIN scope | Sandbox test evidence | Live certification | Status/owner |
|---|---|---|---|---|---|---|---|
| Razorpay PG | TBD | Create/fetch/capture/payment status | Provider order/payment refs, exact amount/currency, event ID/signature | Per method/account/transaction | Pending | Pending | Pending |
| Razorpay PG | TBD | Refund | Partial/full, idempotency, timeout/fetch/reconciliation | Account and payment limits | Pending | Pending | Pending |
| Razorpay PG | TBD | Settlement/reconciliation | Settlement file/ID, fees/tax/net/UTR | Settlement schedule | Pending | Pending | Pending |
| RazorpayX | TBD | Seller payout | Beneficiary validation, submit/fetch, status, UTR, idempotency | Source account, amount/mode limits | Pending | Pending | Pending |
| Carrier | TBD | OBD | Signed event, agent reference, OTP verification reference/outcome, refusal | PIN/category/item coverage | Pending | Pending | Pending |
| Agora | TBD | Token and webhook | Participant/channel scope, TTL, signature, recording policy | App/region/product plan | Pending | Pending | Pending |

Evidence record: artifact URL, hash, account/environment, date, owner, reviewer, result, constraints and expiry/revalidation date.
