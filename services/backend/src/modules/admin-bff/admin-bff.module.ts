import { Module } from '@nestjs/common';

import { IdentityModule } from '../identity/identity.module';
import { IDENTITY_REPOSITORY } from '../identity/domain/identity.ports';
import type { IdentityRepository } from '../identity/domain/identity.ports';
import { PlatformModule } from '../platform/platform.module';
import { AuditWriter } from '../platform/application/audit-writer.service';
import { FeatureFlagService } from '../platform/application/feature-flag.service';
import {
  GetAdminMeUseCase,
  GetAdminNavigationUseCase,
  GetAdminOverviewUseCase,
} from './application/admin-bff.use-cases';
import { AdminBffController } from './presentation/admin-bff.controller';

@Module({
  imports: [IdentityModule, PlatformModule],
  controllers: [AdminBffController],
  providers: [
    {
      provide: GetAdminMeUseCase,
      inject: [AuditWriter],
      useFactory: (audit: AuditWriter) => new GetAdminMeUseCase(audit),
    },
    {
      provide: GetAdminNavigationUseCase,
      inject: [AuditWriter],
      useFactory: (audit: AuditWriter) => new GetAdminNavigationUseCase(audit),
    },
    {
      provide: GetAdminOverviewUseCase,
      inject: [IDENTITY_REPOSITORY, FeatureFlagService, AuditWriter],
      useFactory: (identity: IdentityRepository, flags: FeatureFlagService, audit: AuditWriter) =>
        new GetAdminOverviewUseCase(identity, flags, audit),
    },
  ],
})
export class AdminBffModule {}
