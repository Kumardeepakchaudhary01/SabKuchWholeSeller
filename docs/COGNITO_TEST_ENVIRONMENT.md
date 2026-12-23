# Cognito test environment preparation

**Status:** M4 backend JWT verification is implemented. Live Cognito integration is still unverified because no dedicated test User Pool is configured.  
**Scope:** Dedicated non-production Cognito configuration for M4 and later identity work.  
**Out of scope:** Production User Pools, real customer identities, AWS resource creation, and storing tokens in Git.

## Required application configuration

M4 needs these values from a dedicated development/test User Pool when `AUTH_MODE=cognito`. They remain placeholders in `.env.example` and are rejected in staging/production:

| Variable | Purpose |
|---|---|
| `AWS_REGION` | Cognito region; current local default is `ap-south-1` |
| `COGNITO_USER_POOL_ID` | Test User Pool identifier |
| `COGNITO_ISSUER` | Expected JWT issuer, typically `https://cognito-idp.<region>.amazonaws.com/<pool-id>` |
| `COGNITO_CLIENT_ID` | Buyer/Seller app client ID; access tokens use `client_id` |
| `COGNITO_ADMIN_CLIENT_ID` | Separate Admin app client ID |
| `COGNITO_JWKS_URI` | JWKS URL used to validate token signatures |
| `AUTH_MODE` | `local` for signed test tokens; `cognito` for a real test pool |

Do not put access tokens, refresh tokens, client secrets, or production pool IDs in Git.

Admin authentication remains a separate pool/client from Buyer/Seller mobile identity, per LLD §3.8. M4 enforces separate mobile and Admin client IDs.

## Local mocked tests versus real Cognito integration tests

| Mode | When to use | What it proves | What it does not prove |
|---|---|---|---|
| Local mocked tests | Default CI and day-to-day development | JWT claim mapping, fail-closed validation, session/role logic with signed test tokens | Real Cognito issuance, JWKS rotation, hosted UI, SMS/OTP delivery |
| Real Cognito integration tests | After a dedicated test User Pool exists | Issuer, audience, `token_use`, expiry and JWKS validation against that test pool | Production readiness, P-16 phone-recovery gates, live customer traffic |

Until a test User Pool is configured, identity tests must stay mocked/local. Do not point local development at a production pool.

## How to configure a dedicated test User Pool later

These are manual AWS console/CLI steps for an authorized operator. This repository does not create or modify AWS resources.

1. Create a **non-production** User Pool in `ap-south-1`, clearly named for development/test.
2. Create a Buyer/Seller app client with refresh-token rotation enabled. Do not reuse a production client.
3. If Admin identity is tested, create a separate Admin app client or pool. Do not promote Buyer/Seller tokens into Admin access.
4. Copy only pool ID, issuer, client ID and JWKS URI into a local untracked `.env`.
5. Keep `.env` untracked. Commit only placeholder values in `.env.example`.
6. Use synthetic test users. Do not import real customer phone numbers or identities.
7. Do not store issued access or refresh tokens in the repository, logs or tickets.

## Remaining AWS setup before real Cognito integration tests

- Dedicated test User Pool and app client do not exist in this repository.
- No AWS credentials for Cognito administration are stored here.
- Runtime env validation requires Cognito variables in staging/production and when `AUTH_MODE=cognito`.
- P-16 Cognito/phone-recovery evidence remains pending.
- Local M4 tests used mocked JWKS and signed test tokens.
