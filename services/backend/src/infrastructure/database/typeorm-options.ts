import type { DataSourceOptions } from 'typeorm';

import {
  AdminIdentityEntity,
  AuditEventEntity,
  BuyerProfileEntity,
  ConsumerInboxEntity,
  FeatureFlagEntity,
  IdempotencyRecordEntity,
  OperationJobEntity,
  OutboxEventEntity,
  PermissionEntity,
  RoleEntity,
  RoleGrantEntity,
  RolePermissionEntity,
  SellerProfileEntity,
  SessionAuditEntity,
  SessionEntity,
  UserProfileEntity,
} from './entities';
import { BootstrapPlatform1730000000001 } from './migrations/1730000000001-BootstrapPlatform';
import { PlatformFoundation1730000000002 } from './migrations/1730000000002-PlatformFoundation';
import { ApiFoundation1730000000003 } from './migrations/1730000000003-ApiFoundation';
import { IdentityFoundation1730000000004 } from './migrations/1730000000004-IdentityFoundation';
import { ProfileRlsFoundation1730000000005 } from './migrations/1730000000005-ProfileRlsFoundation';
import { ProfileProvisioningCorrection1730000000006 } from './migrations/1730000000006-ProfileProvisioningCorrection';
import { SellerOnboardingDocuments1730000000007 } from './migrations/1730000000007-SellerOnboardingDocuments';
import { SellerLifecycleTransitionGuard1730000000008 } from './migrations/1730000000008-SellerLifecycleTransitionGuard';
import { DocumentEvidenceSupersession1730000000009 } from './migrations/1730000000009-DocumentEvidenceSupersession';

export interface TypeOrmConnectionConfig {
  databaseUrl: string;
  poolMax?: number;
  poolIdleMs?: number;
  connectTimeoutMs?: number;
  statementTimeoutMs?: number;
  lockTimeoutMs?: number;
}

export function createTypeOrmOptions(
  databaseUrlOrConfig: string | TypeOrmConnectionConfig,
): DataSourceOptions {
  const config =
    typeof databaseUrlOrConfig === 'string'
      ? { databaseUrl: databaseUrlOrConfig }
      : databaseUrlOrConfig;

  const poolMax = config.poolMax ?? 10;
  const poolIdleMs = config.poolIdleMs ?? 10_000;
  const connectTimeoutMs = config.connectTimeoutMs ?? 5_000;
  const statementTimeoutMs = config.statementTimeoutMs ?? 5_000;
  const lockTimeoutMs = config.lockTimeoutMs ?? 2_000;

  return {
    type: 'postgres',
    url: config.databaseUrl,
    synchronize: false,
    migrationsRun: false,
    logging: false,
    entities: [
      OutboxEventEntity,
      IdempotencyRecordEntity,
      FeatureFlagEntity,
      OperationJobEntity,
      AuditEventEntity,
      ConsumerInboxEntity,
      UserProfileEntity,
      BuyerProfileEntity,
      SellerProfileEntity,
      RoleEntity,
      PermissionEntity,
      RolePermissionEntity,
      RoleGrantEntity,
      AdminIdentityEntity,
      SessionEntity,
      SessionAuditEntity,
    ],
    migrations: [
      BootstrapPlatform1730000000001,
      PlatformFoundation1730000000002,
      ApiFoundation1730000000003,
      IdentityFoundation1730000000004,
      ProfileRlsFoundation1730000000005,
      ProfileProvisioningCorrection1730000000006,
      SellerOnboardingDocuments1730000000007,
      SellerLifecycleTransitionGuard1730000000008,
      DocumentEvidenceSupersession1730000000009,
    ],
    migrationsTableName: 'typeorm_migrations',
    extra: {
      max: poolMax,
      idleTimeoutMillis: poolIdleMs,
      connectionTimeoutMillis: connectTimeoutMs,
      options: `-c statement_timeout=${statementTimeoutMs} -c lock_timeout=${lockTimeoutMs}`,
    },
  };
}
