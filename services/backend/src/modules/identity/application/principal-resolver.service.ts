import type { IdentityRepository } from '../domain/identity.ports';
import type { RequestPrincipal, RoleCode, VerifiedAccessToken } from '../domain/identity.types';
import { forbidden, unauthenticated } from './auth-exceptions';
import type { SessionService } from './session.service';

export class PrincipalResolver {
  constructor(
    private readonly identity: IdentityRepository,
    private readonly sessions: SessionService,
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
    const availableRoles = uniqueRoles(
      grants
        .filter((grant) => grant.roleCode !== 'SELLER' || grant.sellerAccessStatus === 'APPROVED')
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
        return grants.some(
          (grant) => grant.roleCode === 'SELLER' && grant.sellerAccessStatus === 'APPROVED',
        );
      }
      return true;
    });
    const permissions = await this.identity.listPermissionsForRoles(permissionRoles);
    const sellerAccessApproved = grants.some(
      (grant) => grant.roleCode === 'SELLER' && grant.sellerAccessStatus === 'APPROVED',
    );

    return {
      userId: user.userId,
      cognitoSub: user.cognitoSub,
      identityKind: user.identityKind,
      status: user.status,
      sessionId: session.sessionId,
      availableRoles,
      activeRole: session.activeRole,
      roleVersion: user.roleVersion,
      permissions,
      sellerAccessApproved,
      createdAt: user.createdAt,
      lastAuthenticatedAt: user.lastAuthenticatedAt,
    };
  }
}

function uniqueRoles(roles: RoleCode[]): RoleCode[] {
  return [...new Set(roles)];
}
