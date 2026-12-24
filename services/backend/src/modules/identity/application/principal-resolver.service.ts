import type { TypeOrmUnitOfWork } from '../../../infrastructure/database/typeorm-unit-of-work';
import { isSellerOperationallyRestricted } from '../../seller/domain/onboarding-lifecycle';
import type { SellerProfileRepository } from '../../seller/domain/seller.types';
import type { IdentityRepository } from '../domain/identity.ports';
import type { RequestPrincipal, RoleCode, VerifiedAccessToken } from '../domain/identity.types';
import { forbidden, unauthenticated } from './auth-exceptions';
import type { SessionService } from './session.service';

export class PrincipalResolver {
  constructor(
    private readonly identity: IdentityRepository,
    private readonly sessions: SessionService,
    private readonly unitOfWork: TypeOrmUnitOfWork,
    private readonly sellers: SellerProfileRepository,
  ) {}

  async resolve(token: VerifiedAccessToken, now = new Date()): Promise<RequestPrincipal> {
    const user = await this.identity.findUserByCognitoSub(token.sub);
    if (!user) {
      throw unauthenticated();
    }
    if (user.identityKind !== token.identityKind) {
      throw unauthenticated();
    }
    if (
      user.status === 'SUSPENDED' ||
      user.status === 'DISABLED' ||
      user.status === 'DELETION_PENDING'
    ) {
      throw forbidden();
    }
    if (user.status !== 'ACTIVE') {
      throw unauthenticated();
    }

    if (user.identityKind === 'ADMIN') {
      const admin = await this.identity.findAdminIdentity(user.userId);
      if (!admin || admin.status !== 'ACTIVE') {
        throw forbidden();
      }
    }

    const session = await this.sessions.bindSession(user, token, now);
    const grants = await this.identity.listActiveGrants(user.userId, now);
    const sellerGrantActive = grants.some((grant) => grant.roleCode === 'SELLER');
    const sellerGrantApproved = grants.some(
      (grant) => grant.roleCode === 'SELLER' && grant.sellerAccessStatus === 'APPROVED',
    );
    const sellerLifecycleState = sellerGrantActive
      ? await this.readSellerLifecycle(user.userId)
      : null;
    const sellerRestricted = isSellerOperationallyRestricted(sellerLifecycleState);
    const sellerOperationalAccess = sellerGrantApproved && !sellerRestricted;
    const availableRoles = uniqueRoles(
      grants
        .filter(
          (grant) =>
            grant.roleCode !== 'SELLER' ||
            (grant.sellerAccessStatus === 'APPROVED' && !sellerRestricted),
        )
        .map((grant) => grant.roleCode),
    );

    if (user.identityKind === 'ADMIN' && !availableRoles.includes('ADMIN')) {
      throw forbidden();
    }
    if (user.identityKind === 'MOBILE' && availableRoles.includes('ADMIN')) {
      throw forbidden();
    }

    const permissionRoles = availableRoles.filter((role) => {
      if (role === 'SELLER') {
        return sellerOperationalAccess;
      }
      return true;
    });
    const permissions = await this.identity.listPermissionsForRoles(permissionRoles);
    if (sellerGrantActive && !sellerOperationalAccess && !sellerRestricted) {
      const sellerPermissions = await this.identity.listPermissionsForRoles(['SELLER']);
      for (const permission of sellerPermissions) {
        if (
          (permission.startsWith('seller.onboarding.') ||
            permission.startsWith('seller.document.')) &&
          !permissions.includes(permission)
        ) {
          permissions.push(permission);
        }
      }
    }
    if (sellerGrantActive && sellerRestricted) {
      const sellerPermissions = await this.identity.listPermissionsForRoles(['SELLER']);
      for (const permission of sellerPermissions) {
        if (permission === 'seller.onboarding.read' && !permissions.includes(permission)) {
          permissions.push(permission);
        }
      }
    }

    const activeRole =
      session.activeRole === 'SELLER' && !availableRoles.includes('SELLER')
        ? null
        : session.activeRole;

    return {
      userId: user.userId,
      cognitoSub: user.cognitoSub,
      identityKind: user.identityKind,
      status: user.status,
      sessionId: session.sessionId,
      availableRoles,
      activeRole,
      roleVersion: user.roleVersion,
      permissions,
      sellerAccessApproved: sellerGrantApproved,
      sellerGrantActive,
      sellerLifecycleState,
      sellerOperationalAccess,
      createdAt: user.createdAt,
      lastAuthenticatedAt: user.lastAuthenticatedAt,
    };
  }

  private async readSellerLifecycle(userId: string): Promise<string | null> {
    return this.unitOfWork.runInTransaction(async () => {
      await this.unitOfWork.setTenantContext({
        userId,
        actorRef: userId,
      });
      const profile = await this.sellers.findByUserId(userId);
      return profile?.lifecycleState ?? null;
    });
  }
}

function uniqueRoles(roles: RoleCode[]): RoleCode[] {
  return [...new Set(roles)];
}
