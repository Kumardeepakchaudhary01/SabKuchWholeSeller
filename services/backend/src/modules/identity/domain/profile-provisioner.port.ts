export interface ProfileProvisionAuditContext {
  actorId: string;
  actorRole: string;
  requestId: string;
  correlationId: string;
  traceId?: string | null;
}

export interface ProfileProvisioner {
  ensureBuyerProfile(userId: string, context: ProfileProvisionAuditContext): Promise<void>;
  ensureSellerProfile(userId: string, context: ProfileProvisionAuditContext): Promise<void>;
}

export const PROFILE_PROVISIONER = Symbol('PROFILE_PROVISIONER');
