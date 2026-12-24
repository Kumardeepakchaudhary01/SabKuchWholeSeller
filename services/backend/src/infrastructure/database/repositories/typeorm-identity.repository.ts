import { Injectable } from '@nestjs/common';
import { DataSource } from 'typeorm';

import type { IdentityRepository } from '../../../modules/identity/domain/identity.ports';
import type {
  AdminIdentityRecord,
  AdminIdentityStatus,
  IdentityKind,
  IdentityStatus,
  RoleCode,
  RoleGrantRecord,
  RoleGrantStatus,
  SellerAccessStatus,
  SessionRecord,
  SessionStatus,
  UserProfileRecord,
} from '../../../modules/identity/domain/identity.types';
import { TypeOrmUnitOfWork } from '../typeorm-unit-of-work';

@Injectable()
export class TypeOrmIdentityRepository implements IdentityRepository {
  constructor(
    private readonly dataSource: DataSource,
    private readonly unitOfWork: TypeOrmUnitOfWork,
  ) {}

  async findUserByCognitoSub(cognitoSub: string): Promise<UserProfileRecord | null> {
    const rows = (await this.query(
      `SELECT * FROM identity.user_profile WHERE cognito_sub = $1 LIMIT 1`,
      [cognitoSub],
    )) as UserRow[];
    return rows[0] ? mapUser(rows[0]) : null;
  }

  async findUserById(userId: string): Promise<UserProfileRecord | null> {
    const rows = (await this.query(
      `SELECT * FROM identity.user_profile WHERE user_id = $1 LIMIT 1`,
      [userId],
    )) as UserRow[];
    return rows[0] ? mapUser(rows[0]) : null;
  }

  async insertUser(profile: UserProfileRecord): Promise<void> {
    await this.query(
      `INSERT INTO identity.user_profile (
         user_id, cognito_sub, identity_kind, status, role_version, version,
         last_authenticated_at, created_at, updated_at
       ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)`,
      [
        profile.userId,
        profile.cognitoSub,
        profile.identityKind,
        profile.status,
        profile.roleVersion,
        profile.version,
        profile.lastAuthenticatedAt,
        profile.createdAt,
        profile.updatedAt,
      ],
    );
  }

  async updateUserStatus(userId: string, status: IdentityStatus, updatedAt: Date): Promise<void> {
    await this.query(
      `UPDATE identity.user_profile
       SET status = $2, version = version + 1, updated_at = $3
       WHERE user_id = $1`,
      [userId, status, updatedAt],
    );
  }

  async touchAuthenticated(userId: string, at: Date): Promise<void> {
    await this.query(
      `UPDATE identity.user_profile
       SET last_authenticated_at = $2, updated_at = $2
       WHERE user_id = $1`,
      [userId, at],
    );
  }

  async incrementRoleVersion(userId: string, updatedAt: Date): Promise<number> {
    const rows = returningRows(
      await this.query(
        `UPDATE identity.user_profile
         SET role_version = role_version + 1, version = version + 1, updated_at = $2
         WHERE user_id = $1
         RETURNING role_version`,
        [userId, updatedAt],
      ),
    ) as Array<{ role_version: number }>;
    return rows[0]?.role_version ?? 1;
  }

  async findAdminIdentity(userId: string): Promise<AdminIdentityRecord | null> {
    const rows = (await this.query(
      `SELECT admin_id, user_id, status FROM identity.admin_identity WHERE user_id = $1 LIMIT 1`,
      [userId],
    )) as Array<{ admin_id: string; user_id: string; status: AdminIdentityStatus }>;
    const row = rows[0];
    return row ? { adminId: row.admin_id, userId: row.user_id, status: row.status } : null;
  }

  async insertAdminIdentity(record: AdminIdentityRecord): Promise<void> {
    await this.query(
      `INSERT INTO identity.admin_identity (admin_id, user_id, status, created_at, updated_at)
       VALUES ($1, $2, $3, now(), now())`,
      [record.adminId, record.userId, record.status],
    );
  }

  async listActiveGrants(userId: string, now: Date): Promise<RoleGrantRecord[]> {
    const rows = (await this.query(
      `SELECT * FROM identity.role_grant
       WHERE user_id = $1
         AND status = 'ACTIVE'
         AND (expires_at IS NULL OR expires_at > $2)`,
      [userId, now],
    )) as GrantRow[];
    return rows.map(mapGrant);
  }

  async findActiveGrant(userId: string, roleCode: RoleCode): Promise<RoleGrantRecord | null> {
    const rows = (await this.query(
      `SELECT * FROM identity.role_grant
       WHERE user_id = $1 AND role_code = $2 AND status = 'ACTIVE'
       LIMIT 1`,
      [userId, roleCode],
    )) as GrantRow[];
    return rows[0] ? mapGrant(rows[0]) : null;
  }

  async insertGrant(grant: RoleGrantRecord): Promise<void> {
    await this.query(
      `INSERT INTO identity.role_grant (
         role_grant_id, user_id, role_code, scope_type, scope_id, status, seller_access_status,
         granted_by, granted_at, revoked_at, expires_at, version
       ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12)`,
      [
        grant.roleGrantId,
        grant.userId,
        grant.roleCode,
        grant.scopeType,
        grant.scopeId,
        grant.status,
        grant.sellerAccessStatus,
        grant.grantedBy,
        grant.grantedAt,
        grant.revokedAt,
        grant.expiresAt,
        grant.version,
      ],
    );
  }

  async revokeGrant(roleGrantId: string, revokedAt: Date): Promise<void> {
    await this.query(
      `UPDATE identity.role_grant
       SET status = 'REVOKED', revoked_at = $2, version = version + 1
       WHERE role_grant_id = $1`,
      [roleGrantId, revokedAt],
    );
  }

  async updateSellerAccess(roleGrantId: string, status: SellerAccessStatus): Promise<void> {
    await this.query(
      `UPDATE identity.role_grant
       SET seller_access_status = $2, version = version + 1
       WHERE role_grant_id = $1`,
      [roleGrantId, status],
    );
  }

  async listPermissionsForRoles(roleCodes: RoleCode[]): Promise<string[]> {
    if (roleCodes.length === 0) {
      return [];
    }
    const rows = (await this.query(
      `SELECT DISTINCT permission_code
       FROM identity.role_permission
       WHERE role_code = ANY($1::text[])
       ORDER BY permission_code`,
      [roleCodes],
    )) as Array<{ permission_code: string }>;
    return rows.map((row) => row.permission_code);
  }

  async findSessionByJtiHash(tokenJtiHash: string): Promise<SessionRecord | null> {
    const rows = (await this.query(
      `SELECT * FROM identity.session WHERE token_jti_hash = $1 LIMIT 1`,
      [tokenJtiHash],
    )) as SessionRow[];
    return rows[0] ? mapSession(rows[0]) : null;
  }

  async findSessionById(sessionId: string): Promise<SessionRecord | null> {
    const rows = (await this.query(`SELECT * FROM identity.session WHERE session_id = $1 LIMIT 1`, [
      sessionId,
    ])) as SessionRow[];
    return rows[0] ? mapSession(rows[0]) : null;
  }

  async insertSession(session: SessionRecord): Promise<void> {
    await this.query(
      `INSERT INTO identity.session (
         session_id, user_id, token_jti_hash, status, active_role, expires_at, revoked_at, created_at, updated_at
       ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)`,
      [
        session.sessionId,
        session.userId,
        session.tokenJtiHash,
        session.status,
        session.activeRole,
        session.expiresAt,
        session.revokedAt,
        session.createdAt,
        session.updatedAt,
      ],
    );
  }

  async updateSession(session: SessionRecord): Promise<void> {
    await this.query(
      `UPDATE identity.session
       SET status = $2, active_role = $3, expires_at = $4, revoked_at = $5, updated_at = $6
       WHERE session_id = $1`,
      [
        session.sessionId,
        session.status,
        session.activeRole,
        session.expiresAt,
        session.revokedAt,
        session.updatedAt,
      ],
    );
  }

  async revokeSessionsForUser(userId: string, revokedAt: Date): Promise<void> {
    await this.query(
      `UPDATE identity.session
       SET status = 'REVOKED', revoked_at = $2, updated_at = $2
       WHERE user_id = $1 AND status = 'ACTIVE'`,
      [userId, revokedAt],
    );
  }

  async clearSellerActiveRole(userId: string, updatedAt: Date): Promise<void> {
    await this.query(
      `UPDATE identity.session
       SET active_role = NULL, updated_at = $2
       WHERE user_id = $1 AND status = 'ACTIVE' AND active_role = 'SELLER'`,
      [userId, updatedAt],
    );
  }

  async countProfiles(identityKind: 'MOBILE' | 'ADMIN', status?: IdentityStatus): Promise<number> {
    const rows = (await this.query(
      status
        ? `SELECT COUNT(*)::int AS count FROM identity.user_profile WHERE identity_kind = $1 AND status = $2`
        : `SELECT COUNT(*)::int AS count FROM identity.user_profile WHERE identity_kind = $1`,
      status ? [identityKind, status] : [identityKind],
    )) as Array<{ count: number }>;
    return rows[0]?.count ?? 0;
  }

  async appendSessionAudit(input: {
    sessionAuditId: string;
    sessionId: string;
    userId: string;
    eventType: string;
    roleVersion: number;
    deviceRef: string | null;
    occurredAt: Date;
  }): Promise<void> {
    await this.query(
      `INSERT INTO identity.session_audit (
         session_audit_id, session_id, user_id, event_type, role_version, device_ref, occurred_at
       ) VALUES ($1,$2,$3,$4,$5,$6,$7)`,
      [
        input.sessionAuditId,
        input.sessionId,
        input.userId,
        input.eventType,
        input.roleVersion,
        input.deviceRef,
        input.occurredAt,
      ],
    );
  }

  private async query(sql: string, params: unknown[] = []): Promise<unknown> {
    const runner = this.unitOfWork.getQueryRunner();
    if (runner) {
      return runner.query(sql, params);
    }
    return this.dataSource.query(sql, params);
  }
}

interface UserRow {
  user_id: string;
  cognito_sub: string;
  identity_kind: IdentityKind;
  status: IdentityStatus;
  role_version: number;
  version: number;
  last_authenticated_at: Date | null;
  created_at: Date;
  updated_at: Date;
}

interface GrantRow {
  role_grant_id: string;
  user_id: string;
  role_code: RoleCode;
  scope_type: string;
  scope_id: string | null;
  status: RoleGrantStatus;
  seller_access_status: SellerAccessStatus | null;
  granted_by: string;
  granted_at: Date;
  revoked_at: Date | null;
  expires_at: Date | null;
  version: number;
}

interface SessionRow {
  session_id: string;
  user_id: string;
  token_jti_hash: string;
  status: SessionStatus;
  active_role: RoleCode | null;
  expires_at: Date;
  revoked_at: Date | null;
  created_at: Date;
  updated_at: Date;
}

function returningRows(result: unknown): unknown[] {
  if (
    Array.isArray(result) &&
    result.length === 2 &&
    Array.isArray(result[0]) &&
    typeof result[1] === 'number'
  ) {
    return result[0];
  }
  return Array.isArray(result) ? result : [];
}

function mapUser(row: UserRow): UserProfileRecord {
  return {
    userId: row.user_id,
    cognitoSub: row.cognito_sub,
    identityKind: row.identity_kind,
    status: row.status,
    roleVersion: row.role_version,
    version: row.version,
    lastAuthenticatedAt: row.last_authenticated_at,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function mapGrant(row: GrantRow): RoleGrantRecord {
  return {
    roleGrantId: row.role_grant_id,
    userId: row.user_id,
    roleCode: row.role_code,
    scopeType: row.scope_type,
    scopeId: row.scope_id,
    status: row.status,
    sellerAccessStatus: row.seller_access_status,
    grantedBy: row.granted_by,
    grantedAt: row.granted_at,
    revokedAt: row.revoked_at,
    expiresAt: row.expires_at,
    version: row.version,
  };
}

function mapSession(row: SessionRow): SessionRecord {
  return {
    sessionId: row.session_id,
    userId: row.user_id,
    tokenJtiHash: row.token_jti_hash,
    status: row.status,
    activeRole: row.active_role,
    expiresAt: row.expires_at,
    revokedAt: row.revoked_at,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}
