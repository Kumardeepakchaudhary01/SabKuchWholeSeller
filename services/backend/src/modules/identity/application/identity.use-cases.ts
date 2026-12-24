import type { AuditWriter } from '../../platform/application/audit-writer.service';
import type { IdentityRepository } from '../domain/identity.ports';
import type { RequestPrincipal } from '../domain/identity.types';
import { roleNotGranted } from './auth-exceptions';
import type { SessionService } from './session.service';

export interface RequestAuditContext {
  requestId: string;
  correlationId: string;
  traceId: string;
}

export class GetMeUseCase {
  execute(principal: RequestPrincipal): {
    userId: string;
    status: string;
    identityKind: string;
    availableRoles: string[];
    activeRole: string | null;
    roleVersion: number;
    sellerLifecycleState: string | null;
    sellerOperationalAccess: boolean;
  } {
    return {
      userId: principal.userId,
      status: principal.status,
      identityKind: principal.identityKind,
      availableRoles: principal.availableRoles,
      activeRole: principal.activeRole,
      roleVersion: principal.roleVersion,
      sellerLifecycleState: principal.sellerLifecycleState,
      sellerOperationalAccess: principal.sellerOperationalAccess,
    };
  }
}

export class LogoutUseCase {
  constructor(
    private readonly sessions: SessionService,
    private readonly audit: AuditWriter,
  ) {}

  async execute(
    principal: RequestPrincipal,
    context: RequestAuditContext,
  ): Promise<{ revoked: true }> {
    await this.sessions.revokeCurrent(principal);
    await this.audit.append({
      eventType: 'identity.session.revoked',
      actorId: principal.userId,
      actorRole: principal.activeRole ?? principal.identityKind,
      action: 'LOGOUT',
      targetType: 'identity.session',
      targetId: principal.sessionId,
      purposeCode: 'SESSION',
      reasonCode: 'USER_LOGOUT',
      requestId: context.requestId,
      correlationId: context.correlationId,
      traceId: context.traceId,
      outcome: 'SUCCESS',
    });
    return { revoked: true };
  }
}

export class SetActiveRoleUseCase {
  constructor(
    private readonly identity: IdentityRepository,
    private readonly sessions: SessionService,
  ) {}

  async execute(
    principal: RequestPrincipal,
    role: 'BUYER' | 'SELLER',
  ): Promise<{
    userId: string;
    availableRoles: string[];
    activeRole: string;
    roleVersion: number;
  }> {
    if (principal.identityKind !== 'MOBILE') {
      throw roleNotGranted();
    }
    if (!principal.availableRoles.includes(role)) {
      throw roleNotGranted();
    }
    const grant = await this.identity.findActiveGrant(principal.userId, role);
    if (!grant) {
      throw roleNotGranted();
    }
    if (role === 'SELLER' && grant.sellerAccessStatus !== 'APPROVED') {
      throw roleNotGranted();
    }
    if (role === 'SELLER' && !principal.sellerOperationalAccess) {
      throw roleNotGranted();
    }
    const roleVersion = await this.sessions.setActiveRole(principal, role);
    return {
      userId: principal.userId,
      availableRoles: principal.availableRoles,
      activeRole: role,
      roleVersion,
    };
  }
}
