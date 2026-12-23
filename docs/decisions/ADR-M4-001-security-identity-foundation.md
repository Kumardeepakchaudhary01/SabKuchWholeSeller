# ADR-M4-001 — Security foundation and identity

**Status:** Accepted  
**Date:** 23 December 2026

## Context

M4 required Cognito JWT verification, internal principal mapping, RBAC, session revocation and audit on top of the M3 API foundation. The canonical LLD names identity tables `user_profile`, `role_grant`, `session_audit` and `admin_identity`. The M4 task brief used generic names such as `principals` and suggested `GET /api/v1/auth/me`. LLD §3.5 and the starter OpenAPI use `GET /api/v1/me`.

Roadmap Phase 2 also lists OTP issuance, refresh reuse detection, Admin BFF, attestation and PostgreSQL RLS. Those items remain later work. M4 implements the backend security foundation only.

## Decision

1. Follow LLD table and route names. Do not create a parallel `principals` schema. Canonical current-user route is `GET /api/v1/me`.
2. Add `jose` for JWKS retrieval and JWT verification. Do not hardcode Cognito public keys. Do not add the AWS SDK in M4.
3. Accept only Cognito-style access tokens on protected APIs. Reject ID tokens, `alg=none`, unknown `kid`, wrong issuer and wrong client ID.
4. Map identity by unique `cognito_sub`. Do not use email as the identity key. Do not auto-create a principal from a valid token; missing mapping fails closed.
5. Store authorization in PostgreSQL role grants and a permission catalogue (`identity.role`, `identity.permission`, `identity.role_permission`). Cognito custom attributes are not authoritative.
6. Keep Admin identity separate (`identity_kind=ADMIN` plus `admin_identity`). Buyer/Seller tokens cannot be promoted to Admin access. There is no public Admin registration.
7. Track application sessions by hashed token `jti`. Never store raw access or refresh tokens. Refresh tokens remain Cognito-managed.
8. Local/test uses `AUTH_MODE=local` with signed test tokens. Staging/production require `AUTH_MODE=cognito` and non-placeholder Cognito configuration.
9. Defer OTP, refresh rotation, Admin BFF, attestation, RLS, Buyer/Seller profiles and application rate-limit policy. Edge WAF/API Gateway remains the documented coarse abuse-control layer.

## Consequences

- Logout and role revocation mark the local session revoked. An already-issued JWT remains independently verifiable until `exp`, but SessionGuard rejects the revoked session.
- Seller permission requires an `APPROVED` Seller grant. A `SELLER` role with `PENDING` access is not sufficient.
- Protected phone/email columns from LLD §8.9 are deferred until identity onboarding; M4 stores no Cognito PII.
- Live Cognito issuance, hosted UI and SMS/OTP are not verified by local mocked tests.
