# Security Implementation Checklist

## Security objective

Only authenticated identities and trusted workloads may perform permitted operations, and every operation must be authorized against the requested object, tenant, state and purpose. A mobile request cannot be proven safe merely because it claims to come from the official app.

## Network and ingress

- Public edge: API Gateway REST + WAF for explicitly public catalogue/auth endpoints and mobile API routes.
- Private runtime: ECS, database, Redis, queues, object stores and provider credentials are not publicly addressable.
- Admin browser calls only the Next.js BFF. Admin backend routes require private ingress plus workload identity/mTLS or equivalent.
- CORS is restricted to exact Admin web origins. CORS is not API authorization and does not protect native apps.
- Provider webhooks have dedicated routes and cryptographic signatures; do not require Cognito tokens on provider webhook routes.

## Authentication and authorization

- Validate JWT signature, issuer, audience, token use, expiry, not-before and algorithm using trusted JWKS.
- Resolve current user session, active role grant and role version from server-side data.
- Deny by default. Verify permission, purpose, step-up requirement and current workflow state.
- Derive Buyer/Seller scope from authenticated identity/role mapping, never from request body/query.
- Check resource ownership and tenant scope on every read and mutation.
- Enforce database RLS as defense in depth. Test using non-owner, non-BYPASSRLS runtime roles.
- Hide UI controls for usability, but never treat hidden controls as security controls.

## Mobile integrity and device risk

- Android: server verifies Google Play Integrity token, package/signing digest, nonce/request hash and timestamp.
- iOS: server verifies Apple App Attest assertion/key registration where supported.
- Bind attestation to nonce + user/session + device + HTTP method/path + body hash + short expiry; persist nonce consumption.
- Require stronger attestation for high-risk mutations such as checkout, payment attempt, bank/address/phone changes, Seller stock changes and refund requests.
- Attestation outages fail closed for high-risk operations; public catalogue reads may remain available.
- Root/jailbreak/emulator signals are risk inputs, not sole proof. No shared secret is embedded in the app.

## Admin security

- Separate Admin authentication/session policy.
- Secure, HttpOnly, SameSite cookies; server-side token storage; CSRF protection; short session and idle timeout.
- MFA and fresh step-up for payout, refund, beneficiary, permission, role and markup changes.
- Maker and checker must be different human identities.
- Purpose, reason, evidence and before/after diff required for sensitive commands.

## Data and files

- Encrypt sensitive values with KMS envelope encryption and least-privilege decrypt roles.
- Mask phone, email, address, bank and KYC data by default; reveal only for permission + purpose + reason and audit.
- Do not log OTP, access/refresh token, PAN, bank account, identity document contents, full address or provider secret.
- Upload direct to private quarantine path using short-lived single-object signed URLs; validate size, extension, MIME and magic bytes; scan; only clean objects are moved to approved storage.
- Never expose quarantined/unscanned documents to Admin reviewers or downstream services.

## Financial controls

- Integer paise, decimal-safe calculation, append-only balanced double-entry ledger.
- Idempotency for checkout, payment attempt, refund, shipment booking, payout and provider webhook processing.
- A client callback cannot mark payment captured.
- Admin cannot directly overwrite captured payment, OBD accepted, carrier delivery, payable or posted journal.
- Unknown payment/payout/refund outcome blocks duplicate action pending provider fetch/reconciliation.
- Maker/checker and verified beneficiary version required for payouts.

## Security testing minimum

- IDOR/BOLA and cross-Buyer/cross-Seller tests for every object family.
- RLS bypass and connection-pool tenant-context leakage tests.
- JWT invalid issuer/audience/expired/revoked/algorithm tests.
- App attestation replay, nonce substitution and wrong-app tests.
- CSRF, CORS, CSP, session fixation and Admin direct API bypass tests.
- Rate limit and brute-force tests for OTP/recovery/checkout/payment/refund.
- Webhook bad signature, wrong account, replay, duplicate and out-of-order tests.
- Upload malware, MIME spoof, oversized file, archive bomb and unauthorized download tests.
- PII/secrets log scan and export masking tests.
- Dependency/SAST/SCA/DAST/IaC/container scans plus independent penetration testing before production.
