export type IdentityKind = 'MOBILE' | 'ADMIN';
export type IdentityStatus = 'ACTIVE' | 'SUSPENDED' | 'DISABLED' | 'DELETION_PENDING';
export type RoleCode = 'BUYER' | 'SELLER' | 'ADMIN';
export type RoleGrantStatus = 'ACTIVE' | 'REVOKED' | 'EXPIRED' | 'INACTIVE';
export type SellerAccessStatus = 'PENDING' | 'APPROVED';
export type SessionStatus = 'ACTIVE' | 'REVOKED' | 'EXPIRED';
export type AdminIdentityStatus = 'ACTIVE' | 'SUSPENDED' | 'DISABLED';

export interface UserProfileRecord {
  userId: string;
  cognitoSub: string;
  identityKind: IdentityKind;
  status: IdentityStatus;
  roleVersion: number;
  version: number;
  lastAuthenticatedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface RoleGrantRecord {
  roleGrantId: string;
  userId: string;
  roleCode: RoleCode;
  scopeType: string;
  scopeId: string | null;
  status: RoleGrantStatus;
  sellerAccessStatus: SellerAccessStatus | null;
  grantedBy: string;
  grantedAt: Date;
  revokedAt: Date | null;
  expiresAt: Date | null;
  version: number;
}

export interface SessionRecord {
  sessionId: string;
  userId: string;
  tokenJtiHash: string;
  status: SessionStatus;
  activeRole: RoleCode | null;
  expiresAt: Date;
  revokedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface AdminIdentityRecord {
  adminId: string;
  userId: string;
  status: AdminIdentityStatus;
}

export interface VerifiedAccessToken {
  sub: string;
  jti: string;
  clientId: string;
  tokenUse: 'access';
  issuer: string;
  expiresAt: Date;
  issuedAt: Date;
  identityKind: IdentityKind;
}

export interface RequestPrincipal {
  userId: string;
  cognitoSub: string;
  identityKind: IdentityKind;
  status: IdentityStatus;
  sessionId: string;
  availableRoles: RoleCode[];
  activeRole: RoleCode | null;
  roleVersion: number;
  permissions: string[];
  sellerAccessApproved: boolean;
  sellerGrantActive: boolean;
  sellerLifecycleState: string | null;
  sellerOperationalAccess: boolean;
  createdAt: Date;
  lastAuthenticatedAt: Date | null;
}

export const PRINCIPAL_KEY = 'sabkuchPrincipal';
export const VERIFIED_TOKEN_KEY = 'sabkuchVerifiedToken';
