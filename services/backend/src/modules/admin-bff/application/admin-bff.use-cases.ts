import type { AuditWriter } from '../../platform/application/audit-writer.service';
import type { FeatureFlagService } from '../../platform/application/feature-flag.service';
import type { IdentityRepository } from '../../identity/domain/identity.ports';
import type { RequestPrincipal } from '../../identity/domain/identity.types';
import { CANONICAL_ADMIN_NAVIGATION } from '../domain/admin-navigation';

export interface AdminAuditContext {
  requestId: string;
  correlationId: string;
  traceId: string;
}

export class GetAdminMeUseCase {
  constructor(private readonly audit: AuditWriter) {}

  async execute(
    principal: RequestPrincipal,
    context: AdminAuditContext,
  ): Promise<{
    userId: string;
    identityKind: 'ADMIN';
    status: string;
    permissions: string[];
    roleVersion: number;
  }> {
    await this.audit.append({
      eventType: 'admin.identity.view',
      actorId: principal.userId,
      actorRole: 'ADMIN',
      action: 'READ',
      targetType: 'admin.identity',
      targetId: principal.userId,
      purposeCode: 'ADMIN_BFF',
      reasonCode: 'IDENTITY_READ',
      requestId: context.requestId,
      correlationId: context.correlationId,
      traceId: context.traceId,
      outcome: 'SUCCESS',
    });

    return {
      userId: principal.userId,
      identityKind: 'ADMIN',
      status: principal.status,
      permissions: principal.permissions.filter((permission) => permission.startsWith('admin.')),
      roleVersion: principal.roleVersion,
    };
  }
}

export class GetAdminNavigationUseCase {
  constructor(private readonly audit: AuditWriter) {}

  async execute(
    principal: RequestPrincipal,
    context: AdminAuditContext,
  ): Promise<{
    items: Array<{ id: string; label: string }>;
  }> {
    const items = CANONICAL_ADMIN_NAVIGATION.filter(
      (item) => item.permission !== null && principal.permissions.includes(item.permission),
    ).map((item) => ({ id: item.id, label: item.label }));

    await this.audit.append({
      eventType: 'admin.navigation.view',
      actorId: principal.userId,
      actorRole: 'ADMIN',
      action: 'READ',
      targetType: 'admin.navigation',
      targetId: principal.userId,
      purposeCode: 'ADMIN_BFF',
      reasonCode: 'NAVIGATION_READ',
      requestId: context.requestId,
      correlationId: context.correlationId,
      traceId: context.traceId,
      outcome: 'SUCCESS',
    });

    return { items };
  }
}

export class GetAdminOverviewUseCase {
  constructor(
    private readonly identity: IdentityRepository,
    private readonly flags: FeatureFlagService,
    private readonly audit: AuditWriter,
  ) {}

  async execute(
    principal: RequestPrincipal,
    context: AdminAuditContext,
  ): Promise<{
    generatedAt: string;
    identity: {
      available: true;
      adminPrincipalCount: number;
      activeAdminPrincipalCount: number;
      mobilePrincipalCount: number;
    };
    featureFlags: {
      available: true;
      flags: Array<{ flagKey: string; enabled: boolean }>;
    };
    deferredMetrics: Array<{ metric: string; reason: string }>;
  }> {
    const [adminPrincipalCount, activeAdminPrincipalCount, mobilePrincipalCount, flags] =
      await Promise.all([
        this.identity.countProfiles('ADMIN'),
        this.identity.countProfiles('ADMIN', 'ACTIVE'),
        this.identity.countProfiles('MOBILE'),
        this.flags.listFlags(),
      ]);

    await this.audit.append({
      eventType: 'admin.dashboard.view',
      actorId: principal.userId,
      actorRole: 'ADMIN',
      action: 'READ',
      targetType: 'admin.overview',
      targetId: principal.userId,
      purposeCode: 'ADMIN_BFF',
      reasonCode: 'OVERVIEW_READ',
      requestId: context.requestId,
      correlationId: context.correlationId,
      traceId: context.traceId,
      outcome: 'SUCCESS',
    });

    return {
      generatedAt: new Date().toISOString(),
      identity: {
        available: true,
        adminPrincipalCount,
        activeAdminPrincipalCount,
        mobilePrincipalCount,
      },
      featureFlags: {
        available: true,
        flags,
      },
      deferredMetrics: [
        {
          metric: 'buyerCount',
          reason: 'buyer.buyer_profile is not implemented.',
        },
        {
          metric: 'sellerCount',
          reason: 'seller.seller_profile is not implemented.',
        },
        {
          metric: 'pendingSellerVerification',
          reason: 'Seller verification workflow is not implemented.',
        },
        {
          metric: 'orderStatusDistribution',
          reason: 'Order module is not implemented.',
        },
        {
          metric: 'gmv',
          reason: 'GMV requires approved metric definitions and order data.',
        },
        {
          metric: 'paymentCollection',
          reason: 'Payment collection is not implemented.',
        },
        {
          metric: 'sellerPayable',
          reason: 'Seller payable ledger is not implemented.',
        },
        {
          metric: 'sellerPayout',
          reason: 'Seller payout is not implemented.',
        },
        {
          metric: 'platformMargin',
          reason: 'Platform margin is not implemented.',
        },
      ],
    };
  }
}
