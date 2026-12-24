import { createUuidV7 } from '@sabkuch/domain-kernel';

import type { UnitOfWork } from '../../../infrastructure/database/unit-of-work';
import type { AuditWriter } from '../../platform/application/audit-writer.service';
import type { IdentityRepository } from '../domain/identity.ports';
import type { ProfileProvisioner } from '../domain/profile-provisioner.port';
import type {
  IdentityKind,
  IdentityStatus,
  RequestPrincipal,
  RoleCode,
  UserProfileRecord,
} from '../domain/identity.types';
import { forbidden } from './auth-exceptions';

export interface IdentityAuditContext {
  actorId: string;
  actorRole: string;
  requestId: string;
  correlationId: string;
  traceId?: string | null;
}

export class IdentityAdminService {
  constructor(
    private readonly identity: IdentityRepository,
    private readonly audit: AuditWriter,
    private readonly unitOfWork: UnitOfWork,
    private readonly profiles: ProfileProvisioner,
  ) {}

  async createPrincipal(input: {
    cognitoSub: string;
    identityKind: IdentityKind;
    context: IdentityAuditContext;
  }): Promise<UserProfileRecord> {
    const now = new Date();
    const profile: UserProfileRecord = {
      userId: createUuidV7(now.getTime()),
      cognitoSub: input.cognitoSub,
      identityKind: input.identityKind,
      status: 'ACTIVE',
      roleVersion: 1,
      version: 1,
      lastAuthenticatedAt: null,
      createdAt: now,
      updatedAt: now,
    };

    await this.unitOfWork.runInTransaction(async () => {
      await this.identity.insertUser(profile);
      if (input.identityKind === 'ADMIN') {
        await this.identity.insertAdminIdentity({
          adminId: createUuidV7(now.getTime()),
          userId: profile.userId,
          status: 'ACTIVE',
        });
      }
      await this.audit.append({
        eventType: 'identity.principal.created',
        actorId: input.context.actorId,
        actorRole: input.context.actorRole,
        action: 'CREATE',
        targetType: 'identity.user_profile',
        targetId: profile.userId,
        purposeCode: 'IDENTITY_ADMIN',
        reasonCode: 'PRINCIPAL_LINKED',
        requestId: input.context.requestId,
        correlationId: input.context.correlationId,
        traceId: input.context.traceId ?? null,
        outcome: 'SUCCESS',
        metadata: { identityKind: input.identityKind },
      });
    });

    return profile;
  }

  async grantRole(input: {
    actor: RequestPrincipal | { userId: string; permissions: string[] };
    targetUserId: string;
    roleCode: RoleCode;
    sellerAccessStatus?: 'PENDING' | 'APPROVED' | null;
    context: IdentityAuditContext;
  }): Promise<string> {
    if (input.actor.userId === input.targetUserId) {
      throw forbidden();
    }
    if (!input.actor.permissions.includes('admin.access.manage')) {
      throw forbidden();
    }

    const target = await this.identity.findUserById(input.targetUserId);
    if (!target) {
      throw forbidden();
    }
    if (input.roleCode === 'ADMIN' && target.identityKind !== 'ADMIN') {
      throw forbidden();
    }
    if (input.roleCode !== 'ADMIN' && target.identityKind !== 'MOBILE') {
      throw forbidden();
    }

    const now = new Date();
    const roleGrantId = createUuidV7(now.getTime());
    await this.unitOfWork.runInTransaction(async () => {
      await this.identity.insertGrant({
        roleGrantId,
        userId: input.targetUserId,
        roleCode: input.roleCode,
        scopeType: 'GLOBAL',
        scopeId: null,
        status: 'ACTIVE',
        sellerAccessStatus:
          input.roleCode === 'SELLER' ? (input.sellerAccessStatus ?? 'PENDING') : null,
        grantedBy: input.actor.userId,
        grantedAt: now,
        revokedAt: null,
        expiresAt: null,
        version: 1,
      });
      const provisionContext = {
        ...input.context,
        actorId: input.actor.userId,
      };
      if (input.roleCode === 'BUYER') {
        await this.profiles.ensureBuyerProfile(input.targetUserId, provisionContext);
      }
      if (input.roleCode === 'SELLER') {
        await this.profiles.ensureSellerProfile(input.targetUserId, provisionContext);
      }
      await this.audit.append({
        eventType: 'identity.role_grant.changed',
        actorId: input.context.actorId,
        actorRole: input.context.actorRole,
        action: 'GRANT',
        targetType: 'identity.role_grant',
        targetId: roleGrantId,
        purposeCode: 'IDENTITY_ADMIN',
        reasonCode: 'ROLE_ASSIGNED',
        requestId: input.context.requestId,
        correlationId: input.context.correlationId,
        traceId: input.context.traceId ?? null,
        outcome: 'SUCCESS',
        metadata: { roleCode: input.roleCode, targetUserId: input.targetUserId },
      });
    });
    return roleGrantId;
  }

  async revokeRole(input: {
    actor: RequestPrincipal | { userId: string; permissions: string[] };
    targetUserId: string;
    roleCode: RoleCode;
    context: IdentityAuditContext;
  }): Promise<void> {
    if (input.actor.userId === input.targetUserId) {
      throw forbidden();
    }
    if (!input.actor.permissions.includes('admin.access.manage')) {
      throw forbidden();
    }
    const grant = await this.identity.findActiveGrant(input.targetUserId, input.roleCode);
    if (!grant) {
      throw forbidden();
    }
    const now = new Date();
    await this.unitOfWork.runInTransaction(async () => {
      await this.identity.revokeGrant(grant.roleGrantId, now);
      await this.identity.revokeSessionsForUser(input.targetUserId, now);
      await this.audit.append({
        eventType: 'identity.role_grant.changed',
        actorId: input.context.actorId,
        actorRole: input.context.actorRole,
        action: 'REVOKE',
        targetType: 'identity.role_grant',
        targetId: grant.roleGrantId,
        purposeCode: 'IDENTITY_ADMIN',
        reasonCode: 'ROLE_REVOKED',
        requestId: input.context.requestId,
        correlationId: input.context.correlationId,
        traceId: input.context.traceId ?? null,
        outcome: 'SUCCESS',
        metadata: { roleCode: input.roleCode, targetUserId: input.targetUserId },
      });
    });
  }

  async setPrincipalStatus(input: {
    actor: RequestPrincipal | { userId: string; permissions: string[] };
    targetUserId: string;
    status: IdentityStatus;
    context: IdentityAuditContext;
  }): Promise<void> {
    if (!input.actor.permissions.includes('admin.access.manage')) {
      throw forbidden();
    }
    const now = new Date();
    await this.unitOfWork.runInTransaction(async () => {
      await this.identity.updateUserStatus(input.targetUserId, input.status, now);
      if (input.status !== 'ACTIVE') {
        await this.identity.revokeSessionsForUser(input.targetUserId, now);
      }
      await this.audit.append({
        eventType:
          input.status === 'ACTIVE'
            ? 'identity.principal.reactivated'
            : 'identity.principal.suspended',
        actorId: input.context.actorId,
        actorRole: input.context.actorRole,
        action: input.status === 'ACTIVE' ? 'REACTIVATE' : 'SUSPEND',
        targetType: 'identity.user_profile',
        targetId: input.targetUserId,
        purposeCode: 'IDENTITY_ADMIN',
        reasonCode: input.status,
        requestId: input.context.requestId,
        correlationId: input.context.correlationId,
        traceId: input.context.traceId ?? null,
        outcome: 'SUCCESS',
      });
    });
  }

  async clearSellerOperationalRole(input: {
    actor: RequestPrincipal | { userId: string; permissions: string[] };
    targetUserId: string;
    context: IdentityAuditContext;
  }): Promise<void> {
    if (
      !input.actor.permissions.includes('admin.seller.review') &&
      !input.actor.permissions.includes('compliance.case.update')
    ) {
      throw forbidden();
    }
    const now = new Date();
    await this.unitOfWork.runInTransaction(async () => {
      await this.identity.clearSellerActiveRole(input.targetUserId, now);
      await this.identity.incrementRoleVersion(input.targetUserId, now);
      await this.audit.append({
        eventType: 'identity.seller_role.cleared',
        actorId: input.context.actorId,
        actorRole: input.context.actorRole,
        action: 'REVOKE',
        targetType: 'identity.session',
        targetId: input.targetUserId,
        purposeCode: 'SELLER_ONBOARDING',
        reasonCode: 'SELLER_BLOCKED',
        requestId: input.context.requestId,
        correlationId: input.context.correlationId,
        traceId: input.context.traceId ?? null,
        outcome: 'SUCCESS',
        metadata: { targetUserId: input.targetUserId },
      });
    });
  }

  async approveSellerAccess(input: {
    actor: RequestPrincipal | { userId: string; permissions: string[] };
    targetUserId: string;
    context: IdentityAuditContext;
  }): Promise<void> {
    if (!input.actor.permissions.includes('admin.seller.review')) {
      throw forbidden();
    }
    const grant = await this.identity.findActiveGrant(input.targetUserId, 'SELLER');
    if (!grant) {
      throw forbidden();
    }
    if (grant.sellerAccessStatus === 'APPROVED') {
      return;
    }
    await this.unitOfWork.runInTransaction(async () => {
      await this.identity.updateSellerAccess(grant.roleGrantId, 'APPROVED');
      await this.audit.append({
        eventType: 'identity.seller_access.approved',
        actorId: input.context.actorId,
        actorRole: input.context.actorRole,
        action: 'APPROVE',
        targetType: 'identity.role_grant',
        targetId: grant.roleGrantId,
        purposeCode: 'SELLER_ONBOARDING',
        reasonCode: 'SELLER_ACCESS_APPROVED',
        requestId: input.context.requestId,
        correlationId: input.context.correlationId,
        traceId: input.context.traceId ?? null,
        outcome: 'SUCCESS',
        metadata: { targetUserId: input.targetUserId },
      });
    });
  }
}
