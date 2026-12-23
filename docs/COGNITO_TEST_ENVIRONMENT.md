# Cognito test environment preparation

**Status:** Preparation only. M4 identity implementation has not started.  
**Scope:** Dedicated non-production Cognito configuration for later M4 work.  
**Out of scope:** Production User Pools, real customer identities, AWS resource creation, and storing tokens in Git.

## Required application configuration

M4 will need these values from a dedicated development/test User Pool. They are placeholders in `.env.example` and are not yet validated by the runtime schema:

| Variable | Purpose |
|---|---|
| `AWS_REGION` | Cognito region; current local default is `ap-south-1` |
| `COGNITO_USER_POOL_ID` | Test User Pool identifier |
| `COGNITO_ISSUER` | Expected JWT issuer, typically `https://cognito-idp.<region>.amazonaws.com/<pool-id>` |
| `COGNITO_CLIENT_ID` | Test app client ID used as audience |
| `COGNITO_JWKS_URI` | JWKS URL used to validate token signatures |

Do not put access tokens, refresh tokens, client secrets, or production pool IDs in Git.

Admin authentication remains a separate pool/client from Buyer/Seller mobile identity, per LLD §3.8. That split is an M4 implementation concern.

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
- Runtime env validation does not yet require Cognito variables; that belongs to M4.
- P-16 Cognito/phone-recovery evidence remains pending.
