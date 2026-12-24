import { createUuidV7 } from '@sabkuch/domain-kernel';

import type { TypeOrmUnitOfWork } from '../../../infrastructure/database/typeorm-unit-of-work';
import type { ProfileAuditContext } from '../../buyer/application/buyer-profile.use-cases';
import { documentError } from '../../document/application/document-errors';
import { applicableEvidence } from '../../document/domain/document-evidence';
import type { DocumentObjectRepository } from '../../document/domain/document.types';
import { forbidden } from '../../identity/application/auth-exceptions';
import type { IdentityAdminService } from '../../identity/application/identity-admin.service';
import type { RequestPrincipal } from '../../identity/domain/identity.types';
import type { AuditWriter } from '../../platform/application/audit-writer.service';
import type { OutboxRecorder } from '../../platform/application/outbox-recorder.service';
import { nextReviewState } from '../../seller/domain/onboarding-lifecycle';
import type { SellerOnboardingRepository } from '../../seller/domain/onboarding.types';
import type { SellerProfileRepository } from '../../seller/domain/seller.types';
import type { ReviewDecision, VerificationCaseRepository } from '../domain/compliance.types';

export class ListAdminSellersUseCase {
  constructor(
    private readonly onboarding: SellerOnboardingRepository,
    private readonly unitOfWork: TypeOrmUnitOfWork,
  ) {}

  async execute(principal: RequestPrincipal) {
    assertAdmin(principal, 'seller.read');
    return this.unitOfWork.runInTransaction(async () => {
      await this.unitOfWork.setTenantContext({
        userId: principal.userId,
        actorRef: principal.userId,
        adminReview: true,
      });
      return { items: await this.onboarding.listQueue() };
    });
  }
}

export class GetAdminSellerUseCase {
  constructor(
    private readonly profiles: SellerProfileRepository,
    private readonly onboarding: SellerOnboardingRepository,
    private readonly documents: DocumentObjectRepository,
    private readonly cases: VerificationCaseRepository,
    private readonly unitOfWork: TypeOrmUnitOfWork,
    private readonly audit: AuditWriter,
  ) {}

  async execute(principal: RequestPrincipal, sellerId: string, context: ProfileAuditContext) {
    assertAdmin(principal, 'compliance.case.read');
    return this.unitOfWork.runInTransaction(async () => {
      await this.unitOfWork.setTenantContext({
        userId: principal.userId,
        actorRef: principal.userId,
        sellerId,
        adminReview: true,
      });
      const seller = await this.profiles.findBySellerId(sellerId);
      if (!seller) {
        throw documentError('RESOURCE.NOT_FOUND', 404, 'The requested resource was not found.');
      }
      const profile = await this.onboarding.findProfile(sellerId);
      const beneficiary = await this.onboarding.findActiveBeneficiary(sellerId);
      const documents = applicableEvidence(await this.documents.listBySellerId(sellerId));
      const verificationCase = await this.cases.findLatestBySellerId(sellerId);
      await this.audit.append({
        eventType: 'admin.seller.view',
        actorId: principal.userId,
        actorRole: 'ADMIN',
        action: 'READ',
        targetType: 'seller.seller_profile',
        targetId: sellerId,
        tenantId: sellerId,
        purposeCode: 'COMPLIANCE_REVIEW',
        reasonCode: 'SELLER_REVIEW',
        requestId: context.requestId,
        correlationId: context.correlationId,
        traceId: context.traceId,
        outcome: 'SUCCESS',
      });
      return {
        sellerId,
        displayName: seller.displayName,
        lifecycleState: seller.lifecycleState,
        version: seller.version,
        tradeName: profile?.tradeName ?? null,
        entityType: profile?.entityType ?? seller.entityType,
        gstinMasked: profile?.gstinMasked ?? null,
        panMasked: profile?.panMasked ?? null,
        gstVerificationStatus: profile?.gstVerificationStatus ?? 'NOT_STARTED',
        panVerificationStatus: profile?.panVerificationStatus ?? 'NOT_STARTED',
        fssaiVerificationStatus: profile?.fssaiVerificationStatus ?? 'NOT_STARTED',
        sellerVisibleMessage: verificationCase?.sellerVisibleMessage ?? null,
        caseId: verificationCase?.caseId ?? null,
        caseState: verificationCase?.caseState ?? null,
        beneficiary: beneficiary
          ? {
              bankName: beneficiary.bankName,
              accountSuffix: beneficiary.accountSuffix,
              verificationStatus: beneficiary.verificationStatus,
            }
          : null,
        documents: documents.map((document) => ({
          documentId: document.documentId,
          documentType: document.documentType,
          scanState: document.scanState,
          storageState: document.storageState,
          evidenceState: document.evidenceState,
        })),
      };
    });
  }
}

export class ReviewSellerUseCase {
  constructor(
    private readonly profiles: SellerProfileRepository,
    private readonly cases: VerificationCaseRepository,
    private readonly identityAdmin: IdentityAdminService,
    private readonly unitOfWork: TypeOrmUnitOfWork,
    private readonly audit: AuditWriter,
    private readonly outbox: OutboxRecorder,
  ) {}

  async execute(
    principal: RequestPrincipal,
    sellerId: string,
    action: ReviewDecision,
    input: {
      reasonCode: string;
      sellerVisibleMessage?: string;
      internalNote?: string;
      version: number;
    },
    context: ProfileAuditContext,
  ) {
    assertAdmin(
      principal,
      action === 'START_REVIEW' ? 'admin.seller.review' : 'compliance.case.update',
    );
    if (action !== 'START_REVIEW' && action !== 'APPROVE' && !input.reasonCode) {
      throw documentError('REVIEW.REASON_REQUIRED', 400, 'A reason is required.');
    }

    const result = await this.unitOfWork.runInTransaction(async () => {
      await this.unitOfWork.setTenantContext({
        userId: principal.userId,
        actorRef: principal.userId,
        sellerId,
        adminReview: true,
      });
      const seller = await this.profiles.findBySellerId(sellerId);
      if (!seller) {
        throw documentError('RESOURCE.NOT_FOUND', 404, 'The requested resource was not found.');
      }
      if (seller.version !== input.version) {
        throw documentError('RESOURCE.VERSION_CONFLICT', 409, 'The resource version is stale.');
      }
      if (action === 'APPROVE' && seller.lifecycleState === 'APPROVED') {
        return {
          sellerId,
          userId: seller.userId,
          lifecycleState: 'APPROVED' as const,
          version: seller.version,
        };
      }
      let nextState;
      try {
        nextState = nextReviewState(seller.lifecycleState, action);
      } catch {
        throw documentError(
          'ONBOARDING.INVALID_STATE',
          409,
          'The requested review transition is not allowed.',
        );
      }
      const verificationCase = await this.cases.findLatestBySellerId(sellerId);
      if (!verificationCase) {
        throw documentError('RESOURCE.NOT_FOUND', 404, 'The requested resource was not found.');
      }
      const now = new Date();
      await this.profiles.updateLifecycle({
        ...seller,
        lifecycleState: nextState,
        version: seller.version + 1,
        updatedAt: now,
      });
      await this.profiles.appendStatusHistory({
        sellerStatusHistoryId: createUuidV7(now.getTime()),
        sellerId,
        priorState: seller.lifecycleState,
        newState: nextState,
        actorUserId: principal.userId,
        reasonCode: input.reasonCode,
        occurredAt: now,
      });
      await this.cases.update({
        ...verificationCase,
        caseState:
          nextState === 'APPROVED' ||
          nextState === 'REJECTED' ||
          nextState === 'CORRECTION_REQUESTED' ||
          nextState === 'BLOCKED' ||
          nextState === 'UNDER_REVIEW' ||
          nextState === 'SUBMITTED' ||
          nextState === 'DRAFT'
            ? nextState
            : verificationCase.caseState,
        assignedReviewerId: principal.userId,
        sellerVisibleMessage: input.sellerVisibleMessage ?? verificationCase.sellerVisibleMessage,
        internalNote: input.internalNote ?? verificationCase.internalNote,
        version: verificationCase.version + 1,
        updatedAt: now,
      });
      await this.cases.appendDecision({
        decisionId: createUuidV7(now.getTime()),
        caseId: verificationCase.caseId,
        sellerId,
        userId: seller.userId,
        actorUserId: principal.userId,
        decision: action,
        reasonCode: input.reasonCode,
        sellerVisibleMessage: input.sellerVisibleMessage ?? null,
        occurredAt: now,
      });
      await this.audit.append({
        eventType: 'compliance.decision.recorded',
        actorId: principal.userId,
        actorRole: 'ADMIN',
        action,
        targetType: 'compliance.verification_case',
        targetId: verificationCase.caseId,
        tenantId: sellerId,
        purposeCode: 'COMPLIANCE_REVIEW',
        reasonCode: input.reasonCode,
        requestId: context.requestId,
        correlationId: context.correlationId,
        traceId: context.traceId,
        outcome: 'SUCCESS',
      });
      await this.outbox.record({
        eventType: `seller.onboarding.${action.toLowerCase()}`,
        schemaVersion: 1,
        occurredAt: now,
        recordedAt: now,
        aggregateType: 'seller.seller_profile',
        aggregateId: sellerId,
        aggregateVersion: seller.version + 1,
        correlationId: context.correlationId,
        tenantId: sellerId,
        actorRef: principal.userId,
        producer: 'compliance',
        payload: { sellerId, decision: action },
      });
      if (action === 'BLOCK') {
        await this.outbox.record({
          eventType: 'seller.status_changed',
          schemaVersion: 1,
          occurredAt: now,
          recordedAt: now,
          aggregateType: 'seller.seller_profile',
          aggregateId: sellerId,
          aggregateVersion: seller.version + 1,
          correlationId: context.correlationId,
          tenantId: sellerId,
          actorRef: principal.userId,
          producer: 'seller',
          payload: {
            sellerId,
            priorStatus: seller.lifecycleState,
            newStatus: nextState,
            reasonCode: input.reasonCode,
            effectiveAt: now.toISOString(),
          },
        });
        await this.outbox.record({
          eventType: 'seller.blocked',
          schemaVersion: 1,
          occurredAt: now,
          recordedAt: now,
          aggregateType: 'seller.seller_profile',
          aggregateId: sellerId,
          aggregateVersion: seller.version + 1,
          correlationId: context.correlationId,
          tenantId: sellerId,
          actorRef: principal.userId,
          producer: 'seller',
          payload: { sellerId, reasonCode: input.reasonCode },
        });
      }
      return {
        sellerId,
        userId: seller.userId,
        lifecycleState: nextState,
        version: seller.version + 1,
      };
    });

    if (action === 'APPROVE') {
      await this.identityAdmin.approveSellerAccess({
        actor: principal,
        targetUserId: result.userId,
        context: {
          actorId: principal.userId,
          actorRole: 'ADMIN',
          requestId: context.requestId,
          correlationId: context.correlationId,
          traceId: context.traceId,
        },
      });
    }
    if (action === 'BLOCK') {
      await this.identityAdmin.clearSellerOperationalRole({
        actor: principal,
        targetUserId: result.userId,
        context: {
          actorId: principal.userId,
          actorRole: 'ADMIN',
          requestId: context.requestId,
          correlationId: context.correlationId,
          traceId: context.traceId,
        },
      });
    }

    return {
      sellerId: result.sellerId,
      lifecycleState: result.lifecycleState,
      version: result.version,
    };
  }
}

function assertAdmin(principal: RequestPrincipal, permission: string): void {
  if (principal.identityKind !== 'ADMIN' || !principal.permissions.includes(permission)) {
    throw forbidden();
  }
}
