import { createUuidV7 } from '@sabkuch/domain-kernel';

import { ApiException } from '../../../common/http/api-exception';
import type { TypeOrmUnitOfWork } from '../../../infrastructure/database/typeorm-unit-of-work';
import type { AuditWriter } from '../../platform/application/audit-writer.service';
import { forbidden } from '../../identity/application/auth-exceptions';
import type { RequestPrincipal } from '../../identity/domain/identity.types';
import type { ProfileAuditContext } from '../../buyer/application/buyer-profile.use-cases';
import type { SellerProfileRecord, SellerProfileRepository } from '../domain/seller.types';

export interface SellerProfileResponse {
  sellerId: string;
  displayName: string | null;
  entityType: string | null;
  lifecycleState: string;
  sellerAccessApproved: boolean;
  version: number;
}

export class GetSellerProfileUseCase {
  constructor(
    private readonly profiles: SellerProfileRepository,
    private readonly unitOfWork: TypeOrmUnitOfWork,
    private readonly audit: AuditWriter,
  ) {}

  async execute(
    principal: RequestPrincipal,
    context: ProfileAuditContext,
  ): Promise<SellerProfileResponse> {
    assertSellerPrincipal(principal);
    return this.unitOfWork.runInTransaction(async () => {
      await this.unitOfWork.setTenantContext({
        userId: principal.userId,
        actorRef: principal.userId,
      });
      let profile = await this.profiles.findByUserId(principal.userId);
      if (!profile) {
        profile = await createSellerProfile(this.profiles, this.unitOfWork, principal.userId);
        await this.audit.append({
          eventType: 'seller.profile.created',
          actorId: principal.userId,
          actorRole: 'SELLER',
          action: 'CREATE',
          targetType: 'seller.seller_profile',
          targetId: profile.sellerId,
          tenantId: profile.sellerId,
          purposeCode: 'SELLER_PROFILE',
          reasonCode: 'PROFILE_BOOTSTRAP',
          requestId: context.requestId,
          correlationId: context.correlationId,
          traceId: context.traceId,
          outcome: 'SUCCESS',
        });
      } else {
        assertSellerProfileUsable(profile);
        await this.unitOfWork.setTenantContext({
          userId: principal.userId,
          actorRef: principal.userId,
          sellerId: profile.sellerId,
        });
      }
      return toSellerResponse(profile, principal.sellerAccessApproved);
    });
  }
}

export class UpdateSellerProfileUseCase {
  constructor(
    private readonly profiles: SellerProfileRepository,
    private readonly unitOfWork: TypeOrmUnitOfWork,
    private readonly audit: AuditWriter,
  ) {}

  async execute(
    principal: RequestPrincipal,
    input: {
      displayName?: string | undefined;
      entityType?: string | undefined;
      version: number;
    },
    context: ProfileAuditContext,
  ): Promise<SellerProfileResponse> {
    assertSellerPrincipal(principal);
    return this.unitOfWork.runInTransaction(async () => {
      await this.unitOfWork.setTenantContext({
        userId: principal.userId,
        actorRef: principal.userId,
      });
      const current = await this.profiles.findByUserId(principal.userId);
      if (!current) {
        throw profileNotFound();
      }
      assertSellerProfileUsable(current);
      if (current.version !== input.version) {
        throw versionConflict();
      }
      await this.unitOfWork.setTenantContext({
        userId: principal.userId,
        actorRef: principal.userId,
        sellerId: current.sellerId,
      });
      const next: SellerProfileRecord = {
        ...current,
        displayName: input.displayName === undefined ? current.displayName : input.displayName,
        entityType: input.entityType === undefined ? current.entityType : input.entityType,
        version: current.version + 1,
        updatedAt: new Date(),
      };
      try {
        await this.profiles.update(next);
      } catch (error) {
        if (error instanceof Error && error.message === 'SELLER_PROFILE_VERSION_CONFLICT') {
          throw versionConflict();
        }
        throw error;
      }
      await this.audit.append({
        eventType: 'seller.profile.updated',
        actorId: principal.userId,
        actorRole: 'SELLER',
        action: 'UPDATE',
        targetType: 'seller.seller_profile',
        targetId: current.sellerId,
        tenantId: current.sellerId,
        purposeCode: 'SELLER_PROFILE',
        reasonCode: 'PROFILE_UPDATE',
        requestId: context.requestId,
        correlationId: context.correlationId,
        traceId: context.traceId,
        outcome: 'SUCCESS',
      });
      return toSellerResponse(next, principal.sellerAccessApproved);
    });
  }
}

async function createSellerProfile(
  profiles: SellerProfileRepository,
  unitOfWork: TypeOrmUnitOfWork,
  userId: string,
): Promise<SellerProfileRecord> {
  const now = new Date();
  const profile: SellerProfileRecord = {
    sellerId: createUuidV7(now.getTime()),
    userId,
    displayName: null,
    entityType: null,
    lifecycleState: 'DRAFT',
    version: 1,
    createdAt: now,
    updatedAt: now,
  };
  try {
    await profiles.insert(profile);
  } catch (error) {
    if (isUniqueViolation(error)) {
      const existing = await profiles.findByUserId(userId);
      if (existing) {
        await unitOfWork.setTenantContext({
          userId,
          actorRef: userId,
          sellerId: existing.sellerId,
        });
        return existing;
      }
    }
    throw error;
  }
  await unitOfWork.setTenantContext({
    userId,
    actorRef: userId,
    sellerId: profile.sellerId,
  });
  await profiles.appendStatusHistory({
    sellerStatusHistoryId: createUuidV7(now.getTime()),
    sellerId: profile.sellerId,
    priorState: null,
    newState: 'DRAFT',
    actorUserId: userId,
    reasonCode: 'PROFILE_BOOTSTRAP',
    occurredAt: now,
  });
  return profile;
}

function isUniqueViolation(error: unknown): boolean {
  if (typeof error !== 'object' || error === null) {
    return false;
  }
  const candidate = error as { code?: string; driverError?: { code?: string } };
  return candidate.code === '23505' || candidate.driverError?.code === '23505';
}

function assertSellerPrincipal(principal: RequestPrincipal): void {
  if (principal.identityKind !== 'MOBILE' || !principal.availableRoles.includes('SELLER')) {
    throw forbidden();
  }
}

function assertSellerProfileUsable(profile: SellerProfileRecord): void {
  if (profile.lifecycleState === 'SUSPENDED' || profile.lifecycleState === 'BLOCKED') {
    throw forbidden();
  }
}

function toSellerResponse(
  profile: SellerProfileRecord,
  sellerAccessApproved: boolean,
): SellerProfileResponse {
  return {
    sellerId: profile.sellerId,
    displayName: profile.displayName,
    entityType: profile.entityType,
    lifecycleState: profile.lifecycleState,
    sellerAccessApproved,
    version: profile.version,
  };
}

function profileNotFound(): ApiException {
  return new ApiException({
    status: 404,
    code: 'RESOURCE.NOT_FOUND',
    title: 'Not found',
    detail: 'The requested resource was not found.',
    errorClass: 'NOT_FOUND',
    retryable: false,
  });
}

function versionConflict(): ApiException {
  return new ApiException({
    status: 409,
    code: 'RESOURCE.VERSION_CONFLICT',
    title: 'Conflict',
    detail: 'The resource version is stale.',
    errorClass: 'CONFLICT',
    retryable: false,
  });
}
