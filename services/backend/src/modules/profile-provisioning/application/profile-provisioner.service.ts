import { createUuidV7 } from '@sabkuch/domain-kernel';

import type { TypeOrmUnitOfWork } from '../../../infrastructure/database/typeorm-unit-of-work';
import type { BuyerProfileRepository } from '../../buyer/domain/buyer.types';
import type {
  ProfileProvisionAuditContext,
  ProfileProvisioner,
} from '../../identity/domain/profile-provisioner.port';
import type { AuditWriter } from '../../platform/application/audit-writer.service';
import type { SellerProfileRepository } from '../../seller/domain/seller.types';

export class ProfileProvisionerService implements ProfileProvisioner {
  constructor(
    private readonly buyers: BuyerProfileRepository,
    private readonly sellers: SellerProfileRepository,
    private readonly unitOfWork: TypeOrmUnitOfWork,
    private readonly audit: AuditWriter,
  ) {}

  async ensureBuyerProfile(userId: string, context: ProfileProvisionAuditContext): Promise<void> {
    this.requireTransaction();
    await this.unitOfWork.setTenantContext({
      userId,
      actorRef: context.actorId,
    });
    const existing = await this.buyers.findByUserId(userId);
    if (existing) {
      return;
    }

    const now = new Date();
    const profile = {
      buyerId: createUuidV7(now.getTime()),
      userId,
      displayName: null,
      profileStatus: 'INCOMPLETE' as const,
      businessProfileComplete: false,
      version: 1,
      createdAt: now,
      updatedAt: now,
    };
    const inserted = await this.buyers.insertIfAbsent(profile);
    if (!inserted) {
      return;
    }
    await this.unitOfWork.setTenantContext({
      userId,
      actorRef: context.actorId,
      buyerId: profile.buyerId,
    });
    await this.audit.append({
      eventType: 'buyer.profile.created',
      actorId: context.actorId,
      actorRole: context.actorRole,
      action: 'CREATE',
      targetType: 'buyer.buyer_profile',
      targetId: profile.buyerId,
      tenantId: profile.buyerId,
      purposeCode: 'BUYER_PROFILE',
      reasonCode: 'ROLE_GRANT_PROVISION',
      requestId: context.requestId,
      correlationId: context.correlationId,
      traceId: context.traceId ?? null,
      outcome: 'SUCCESS',
    });
  }

  async ensureSellerProfile(userId: string, context: ProfileProvisionAuditContext): Promise<void> {
    this.requireTransaction();
    await this.unitOfWork.setTenantContext({
      userId,
      actorRef: context.actorId,
    });
    const existing = await this.sellers.findByUserId(userId);
    if (existing) {
      return;
    }

    const now = new Date();
    const profile = {
      sellerId: createUuidV7(now.getTime()),
      userId,
      displayName: null,
      entityType: null,
      lifecycleState: 'DRAFT' as const,
      version: 1,
      createdAt: now,
      updatedAt: now,
    };
    const inserted = await this.sellers.insertIfAbsent(profile);
    if (!inserted) {
      return;
    }
    await this.unitOfWork.setTenantContext({
      userId,
      actorRef: context.actorId,
      sellerId: profile.sellerId,
    });
    await this.sellers.appendStatusHistory({
      sellerStatusHistoryId: createUuidV7(now.getTime()),
      sellerId: profile.sellerId,
      priorState: null,
      newState: 'DRAFT',
      actorUserId: context.actorId,
      reasonCode: 'ROLE_GRANT_PROVISION',
      occurredAt: now,
    });
    await this.audit.append({
      eventType: 'seller.profile.created',
      actorId: context.actorId,
      actorRole: context.actorRole,
      action: 'CREATE',
      targetType: 'seller.seller_profile',
      targetId: profile.sellerId,
      tenantId: profile.sellerId,
      purposeCode: 'SELLER_PROFILE',
      reasonCode: 'ROLE_GRANT_PROVISION',
      requestId: context.requestId,
      correlationId: context.correlationId,
      traceId: context.traceId ?? null,
      outcome: 'SUCCESS',
    });
  }

  private requireTransaction(): void {
    if (!this.unitOfWork.isInTransaction()) {
      throw new Error('Profile provisioning requires an active identity transaction.');
    }
  }
}
