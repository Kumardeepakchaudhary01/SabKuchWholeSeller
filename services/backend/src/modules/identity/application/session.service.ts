import { createHash } from 'node:crypto';

import { createUuidV7 } from '@sabkuch/domain-kernel';

import type { IdentityRepository } from '../domain/identity.ports';
import type {
  RequestPrincipal,
  SessionRecord,
  UserProfileRecord,
  VerifiedAccessToken,
} from '../domain/identity.types';
import { sessionRevoked, unauthenticated } from './auth-exceptions';

export class SessionService {
  constructor(private readonly identity: IdentityRepository) {}

  hashJti(jti: string): string {
    return createHash('sha256').update(jti).digest('hex');
  }

  async bindSession(
    user: UserProfileRecord,
    token: VerifiedAccessToken,
    now = new Date(),
  ): Promise<SessionRecord> {
    const tokenJtiHash = this.hashJti(token.jti);
    const existing = await this.identity.findSessionByJtiHash(tokenJtiHash);
    if (existing) {
      if (existing.userId !== user.userId) {
        throw unauthenticated();
      }
      if (existing.status === 'REVOKED') {
        throw sessionRevoked();
      }
      if (existing.status === 'EXPIRED' || existing.expiresAt.getTime() <= now.getTime()) {
        if (existing.status !== 'EXPIRED') {
          await this.identity.updateSession({
            ...existing,
            status: 'EXPIRED',
            updatedAt: now,
          });
        }
        throw sessionRevoked();
      }
      return existing;
    }

    const session: SessionRecord = {
      sessionId: createUuidV7(now.getTime()),
      userId: user.userId,
      tokenJtiHash,
      status: 'ACTIVE',
      activeRole: null,
      expiresAt: token.expiresAt,
      revokedAt: null,
      createdAt: now,
      updatedAt: now,
    };
    await this.identity.insertSession(session);
    await this.identity.appendSessionAudit({
      sessionAuditId: createUuidV7(now.getTime()),
      sessionId: session.sessionId,
      userId: user.userId,
      eventType: 'SESSION_ESTABLISHED',
      roleVersion: user.roleVersion,
      deviceRef: null,
      occurredAt: now,
    });
    await this.identity.touchAuthenticated(user.userId, now);
    return session;
  }

  async revokeCurrent(principal: RequestPrincipal, now = new Date()): Promise<void> {
    const session = await this.identity.findSessionById(principal.sessionId);
    if (!session || session.userId !== principal.userId) {
      throw sessionRevoked();
    }
    if (session.status === 'REVOKED') {
      return;
    }
    await this.identity.updateSession({
      ...session,
      status: 'REVOKED',
      revokedAt: now,
      updatedAt: now,
    });
    await this.identity.appendSessionAudit({
      sessionAuditId: createUuidV7(now.getTime()),
      sessionId: session.sessionId,
      userId: principal.userId,
      eventType: 'SESSION_REVOKED',
      roleVersion: principal.roleVersion,
      deviceRef: null,
      occurredAt: now,
    });
  }

  async setActiveRole(
    principal: RequestPrincipal,
    role: 'BUYER' | 'SELLER',
    now = new Date(),
  ): Promise<number> {
    const session = await this.identity.findSessionById(principal.sessionId);
    if (!session || session.status !== 'ACTIVE' || session.userId !== principal.userId) {
      throw sessionRevoked();
    }
    await this.identity.updateSession({
      ...session,
      activeRole: role,
      updatedAt: now,
    });
    const roleVersion = await this.identity.incrementRoleVersion(principal.userId, now);
    await this.identity.appendSessionAudit({
      sessionAuditId: createUuidV7(now.getTime()),
      sessionId: session.sessionId,
      userId: principal.userId,
      eventType: 'ACTIVE_ROLE_CHANGED',
      roleVersion,
      deviceRef: null,
      occurredAt: now,
    });
    return roleVersion;
  }
}
