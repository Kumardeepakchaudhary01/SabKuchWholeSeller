# RLS policy register

M2 foundation tables are not Seller-owned. Runtime roles remain non-owner, non-superuser and `NOBYPASSRLS`.

| Table | RLS | Notes |
|---|---|---|
| platform.outbox_event | Not enabled | Platform table; worker/API grants only |
| platform.idempotency_record | Not enabled | Scoped by application unique key |
| platform.feature_flag | Not enabled | Runtime roles are read-only |
| platform.operation_job | Not enabled | Platform jobs |
| audit.audit_event | Not enabled | Append-only; runtime UPDATE/DELETE revoked |
| platform.consumer_inbox | Not enabled | Consumer dedupe; runtime UPDATE/DELETE revoked |

Seller-owned table RLS and the mandatory cross-tenant negative suite remain M6.

## M6 profile tables

| Table | RLS | Tenant keys | Notes |
|---|---|---|---|
| buyer.buyer_profile | FORCE | app.user_id, optional app.buyer_id | Owner isolation |
| seller.seller_profile | FORCE | app.user_id, optional app.seller_id | Owner isolation; M8 adds Admin queue/scope policies. Operational Seller APIs also require lifecycle that is not BLOCKED or SUSPENDED |
| seller.seller_status_history | FORCE | app.seller_id | Append-only history |

## M8 onboarding and document tables

Runtime roles remain non-owner and `NOBYPASSRLS`. Missing tenant context returns no rows. Admin has no blanket bypass.

| Table | Policy | Tenant keys | Notes |
|---|---|---|---|
| seller.seller_onboarding_profile | owner + admin queue/scope | app.user_id / app.seller_id / app.admin_review | Queue SELECT may list safe rows after RBAC |
| seller.seller_beneficiary | owner + admin scope | app.user_id / app.seller_id / app.admin_review | Detail requires verified app.seller_id |
| document.upload_session | owner + admin scope | app.user_id / app.seller_id / app.admin_review | Cross-Seller reads return no rows |
| document.document_object | owner + admin scope | app.user_id / app.seller_id / app.admin_review | View URL requires ACTIVE CLEAN plus Admin RBAC. Failed, rejected and superseded history stays inaccessible to Admin reviewers |
| compliance.verification_case | owner + admin queue/scope | app.user_id / app.seller_id / app.admin_review | Review writes stay Seller-scoped |
| compliance.verification_document | owner + admin scope | app.user_id / app.seller_id / app.admin_review | Maps to LLD seller_documents |
| compliance.compliance_decision | owner + admin scope | app.user_id / app.seller_id / app.admin_review | Append-only |

Negative evidence: `m8-onboarding.integration.spec.ts` proves Seller B cannot read Seller A's upload session under FORCE RLS.
