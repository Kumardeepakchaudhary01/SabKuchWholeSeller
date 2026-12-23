import { createUuidV7 } from '@sabkuch/domain-kernel';

import { ApiException } from '../../../common/http/api-exception';
import type { TypeOrmUnitOfWork } from '../../../infrastructure/database/typeorm-unit-of-work';
import type { AuditWriter } from '../../platform/application/audit-writer.service';
import { forbidden } from '../../identity/application/auth-exceptions';
import type { RequestPrincipal } from '../../identity/domain/identity.types';
import type { BuyerProfileRecord, BuyerProfileRepository } from '../domain/buyer.types';

export interface ProfileAuditContext {
  requestId: string;
  correlationId: string;
  traceId: string;
}

export interface BuyerProfileResponse {
  buyerId: string;
  displayName: string | null;
  profileStatus: string;
  businessProfileComplete: boolean;
  version: number;
}

export class GetBuyerProfileUseCase {
  constructor(
    private readonly profiles: BuyerProfileRepository,
    private readonly unitOfWork: TypeOrmUnitOfWork,
    private readonly audit: AuditWriter,
  ) {}

  async execute(
    principal: RequestPrincipal,
    context: ProfileAuditContext,
  ): Promise<BuyerProfileResponse> {
    assertBuyerPrincipal(principal);
    return this.unitOfWork.runInTransaction(async () => {
      await this.unitOfWork.setTenantContext({
        userId: principal.userId,
        actorRef: principal.userId,
      });
      let profile = await this.profiles.findByUserId(principal.userId);
      if (!profile) {
        profile = await createBuyerProfile(this.profiles, principal.userId);
        await this.unitOfWork.setTenantContext({
          userId: principal.userId,
          actorRef: principal.userId,
          buyerId: profile.buyerId,
        });
        await this.audit.append({
          eventType: 'buyer.profile.created',
          actorId: principal.userId,
          actorRole: 'BUYER',
          action: 'CREATE',
          targetType: 'buyer.buyer_profile',
          targetId: profile.buyerId,
          tenantId: profile.buyerId,
          purposeCode: 'BUYER_PROFILE',
          reasonCode: 'PROFILE_BOOTSTRAP',
          requestId: context.requestId,
          correlationId: context.correlationId,
          traceId: context.traceId,
          outcome: 'SUCCESS',
        });
      } else {
        assertBuyerProfileUsable(profile);
        await this.unitOfWork.setTenantContext({
          userId: principal.userId,
          actorRef: principal.userId,
          buyerId: profile.buyerId,
        });
      }
      return toBuyerResponse(profile);
    });
  }
}

export class UpdateBuyerProfileUseCase {
  constructor(
    private readonly profiles: BuyerProfileRepository,
    private readonly unitOfWork: TypeOrmUnitOfWork,
    private readonly audit: AuditWriter,
  ) {}

  async execute(
    principal: RequestPrincipal,
    input: { displayName?: string | undefined; version: number },
    context: ProfileAuditContext,
  ): Promise<BuyerProfileResponse> {
    assertBuyerPrincipal(principal);
    return this.unitOfWork.runInTransaction(async () => {
      await this.unitOfWork.setTenantContext({
        userId: principal.userId,
        actorRef: principal.userId,
      });
      const current = await this.profiles.findByUserId(principal.userId);
      if (!current) {
        throw profileNotFound();
      }
      assertBuyerProfileUsable(current);
      if (current.version !== input.version) {
        throw versionConflict();
      }
      await this.unitOfWork.setTenantContext({
        userId: principal.userId,
        actorRef: principal.userId,
        buyerId: current.buyerId,
      });
      const nextDisplayName =
        input.displayName === undefined ? current.displayName : input.displayName;
      const next: BuyerProfileRecord = {
        ...current,
        displayName: nextDisplayName,
        profileStatus:
          nextDisplayName && nextDisplayName.trim().length > 0 ? 'ACTIVE' : current.profileStatus,
        version: current.version + 1,
        updatedAt: new Date(),
      };
      try {
        await this.profiles.update(next);
      } catch (error) {
        if (error instanceof Error && error.message === 'BUYER_PROFILE_VERSION_CONFLICT') {
          throw versionConflict();
        }
        throw error;
      }
      await this.audit.append({
        eventType: 'buyer.profile.updated',
        actorId: principal.userId,
        actorRole: 'BUYER',
        action: 'UPDATE',
        targetType: 'buyer.buyer_profile',
        targetId: current.buyerId,
        tenantId: current.buyerId,
        purposeCode: 'BUYER_PROFILE',
        reasonCode: 'PROFILE_UPDATE',
        requestId: context.requestId,
        correlationId: context.correlationId,
        traceId: context.traceId,
        outcome: 'SUCCESS',
      });
      return toBuyerResponse(next);
    });
  }
}

async function createBuyerProfile(
  profiles: BuyerProfileRepository,
  userId: string,
): Promise<BuyerProfileRecord> {
  const now = new Date();
  const profile: BuyerProfileRecord = {
    buyerId: createUuidV7(now.getTime()),
    userId,
    displayName: null,
    profileStatus: 'INCOMPLETE',
    businessProfileComplete: false,
    version: 1,
    createdAt: now,
    updatedAt: now,
  };
  try {
    await profiles.insert(profile);
    return profile;
  } catch (error) {
    if (isUniqueViolation(error)) {
      const existing = await profiles.findByUserId(userId);
      if (existing) {
        return existing;
      }
    }
    throw error;
  }
}

function isUniqueViolation(error: unknown): boolean {
  if (typeof error !== 'object' || error === null) {
    return false;
  }
  const candidate = error as { code?: string; driverError?: { code?: string } };
  return candidate.code === '23505' || candidate.driverError?.code === '23505';
}

function assertBuyerPrincipal(principal: RequestPrincipal): void {
  if (principal.identityKind !== 'MOBILE' || !principal.availableRoles.includes('BUYER')) {
    throw forbidden();
  }
}

function assertBuyerProfileUsable(profile: BuyerProfileRecord): void {
  if (profile.profileStatus === 'SUSPENDED') {
    throw forbidden();
  }
}

function toBuyerResponse(profile: BuyerProfileRecord): BuyerProfileResponse {
  return {
    buyerId: profile.buyerId,
    displayName: profile.displayName,
    profileStatus: profile.profileStatus,
    businessProfileComplete: profile.businessProfileComplete,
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
