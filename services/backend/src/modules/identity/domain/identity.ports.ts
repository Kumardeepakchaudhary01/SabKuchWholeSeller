import type {
  AdminIdentityRecord,
  IdentityStatus,
  RoleCode,
  RoleGrantRecord,
  SellerAccessStatus,
  SessionRecord,
  UserProfileRecord,
} from './identity.types';

export interface IdentityRepository {
  findUserByCognitoSub(cognitoSub: string): Promise<UserProfileRecord | null>;
  findUserById(userId: string): Promise<UserProfileRecord | null>;
  insertUser(profile: UserProfileRecord): Promise<void>;
  updateUserStatus(userId: string, status: IdentityStatus, updatedAt: Date): Promise<void>;
  touchAuthenticated(userId: string, at: Date): Promise<void>;
  incrementRoleVersion(userId: string, updatedAt: Date): Promise<number>;
  findAdminIdentity(userId: string): Promise<AdminIdentityRecord | null>;
  insertAdminIdentity(record: AdminIdentityRecord): Promise<void>;
  listActiveGrants(userId: string, now: Date): Promise<RoleGrantRecord[]>;
  findActiveGrant(userId: string, roleCode: RoleCode): Promise<RoleGrantRecord | null>;
  insertGrant(grant: RoleGrantRecord): Promise<void>;
  revokeGrant(roleGrantId: string, revokedAt: Date): Promise<void>;
  updateSellerAccess(roleGrantId: string, status: SellerAccessStatus): Promise<void>;
  listPermissionsForRoles(roleCodes: RoleCode[]): Promise<string[]>;
  findSessionByJtiHash(tokenJtiHash: string): Promise<SessionRecord | null>;
  findSessionById(sessionId: string): Promise<SessionRecord | null>;
  insertSession(session: SessionRecord): Promise<void>;
  updateSession(session: SessionRecord): Promise<void>;
  revokeSessionsForUser(userId: string, revokedAt: Date): Promise<void>;
  clearSellerActiveRole(userId: string, updatedAt: Date): Promise<void>;
  appendSessionAudit(input: {
    sessionAuditId: string;
    sessionId: string;
    userId: string;
    eventType: string;
    roleVersion: number;
    deviceRef: string | null;
    occurredAt: Date;
  }): Promise<void>;
  countProfiles(identityKind: 'MOBILE' | 'ADMIN', status?: IdentityStatus): Promise<number>;
}

export type JwtVerifyKey = Uint8Array | object;

export interface JwksProvider {
  getKey(kid: string): Promise<JwtVerifyKey>;
}

export interface JwtVerificationConfig {
  issuer: string;
  mobileClientId: string;
  adminClientId: string;
  clockToleranceSec: number;
}

export const IDENTITY_REPOSITORY = Symbol('IDENTITY_REPOSITORY');
export const JWKS_PROVIDER = Symbol('JWKS_PROVIDER');
