# External Integration Contract Plan

Every provider is behind a domain-owned port/interface and an adapter. Domain modules must not import provider SDK models. Normalize provider responses into internal types and retain provider references/evidence needed for reconciliation.

| Integration | Port / adapter responsibility | Local test adapter | Production/sandbox evidence required |
|---|---|---|---|
| Razorpay PG | Create/fetch payment, capture/authorize behavior, refund, signature validation, settlement reference | Deterministic fake PG | Account-specific API/SDK, enabled methods, limits, webhook signatures/events, retry/idempotency, refund and settlement sandbox evidence. |
| RazorpayX | Beneficiary validation where available, payout submit/fetch, payout status, reconciliation references | Fake payout adapter | Live account/source account, payout modes, limits, funding, IP policy if relevant, idempotency, webhooks/fetch and bank reconciliation. |
| Carrier | Serviceability, rates, booking, labels, tracking, OBD start/OTP verification, refusal and delivery evidence | Fake carrier with signed fixture events | Contract, PIN/category coverage, exact OBD payload, agent/OTP evidence, refusal/reverse pickup and webhook authentication. |
| Agora | Token issue, channel/participant authorization, session events | Fake token/session adapter | App credentials/region, token TTL/scope, webhook verification, privacy/recording configuration and load/security tests. |
| SMS/OTP | Send, delivery receipt, template mapping | Console/mock sender | Provider contract, India routing, DLT entity/header/template registrations and delivery tests. |
| Email | Transactional template dispatch | Local mail catcher | Sender domain/DNS, provider, bounce/complaint and template evidence. |
| Push | FCM/APNs token registration and push dispatch | Mock sender | Production app credentials, token lifecycle, permission/consent and delivery handling. |
| Document scanning | Scan object, return clean/quarantined/rejected result | Deterministic scanner fixture | Malware scanner operational proof, file type/size limits, scan failure handling and alert. |

## Adapter rules

- Use typed normalized inputs/outputs. Never leak raw provider payload types into domain models.
- Use provider-specific config per environment; no sandbox/live secret reuse.
- Set connection/read timeouts and bounded retry. Do not retry a non-idempotent provider call blindly.
- Persist operation ID, provider account ID, provider resource ID, request hash, response metadata and correlation ID with secrets/PII redacted.
- Verify provider webhook signature over raw request bytes before parsing/normalization.
- Deduplicate provider event IDs and process asynchronously after durable inbox persistence.
- Unknown outcomes are first-class states and trigger fetch/reconciliation.
- Build fake adapters before real provider SDK integration so critical workflows are deterministic in CI.

## No invented provider support

The LLD may define an adapter method, but that does not prove a provider supports that exact capability for the contracted account, product, PIN, category or transaction amount. Mark unsupported/unconfirmed methods as unavailable in configuration; fail closed rather than silently downgrading required behavior.
