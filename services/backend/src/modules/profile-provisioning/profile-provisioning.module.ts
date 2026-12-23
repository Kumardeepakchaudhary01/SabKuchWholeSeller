import { Module } from '@nestjs/common';

import { DatabaseModule } from '../../infrastructure/database/database.module';
import { TypeOrmBuyerProfileRepository } from '../../infrastructure/database/repositories/typeorm-buyer-profile.repository';
import { TypeOrmSellerProfileRepository } from '../../infrastructure/database/repositories/typeorm-seller-profile.repository';
import { TypeOrmUnitOfWork } from '../../infrastructure/database/typeorm-unit-of-work';
import { BUYER_PROFILE_REPOSITORY } from '../buyer/domain/buyer.types';
import { PROFILE_PROVISIONER } from '../identity/domain/profile-provisioner.port';
import { AuditWriter } from '../platform/application/audit-writer.service';
import { PlatformModule } from '../platform/platform.module';
import { SELLER_PROFILE_REPOSITORY } from '../seller/domain/seller.types';
import { ProfileProvisionerService } from './application/profile-provisioner.service';

@Module({
  imports: [DatabaseModule, PlatformModule],
  providers: [
    TypeOrmBuyerProfileRepository,
    TypeOrmSellerProfileRepository,
    {
      provide: BUYER_PROFILE_REPOSITORY,
      useExisting: TypeOrmBuyerProfileRepository,
    },
    {
      provide: SELLER_PROFILE_REPOSITORY,
      useExisting: TypeOrmSellerProfileRepository,
    },
    {
      provide: PROFILE_PROVISIONER,
      inject: [BUYER_PROFILE_REPOSITORY, SELLER_PROFILE_REPOSITORY, TypeOrmUnitOfWork, AuditWriter],
      useFactory: (
        buyers: TypeOrmBuyerProfileRepository,
        sellers: TypeOrmSellerProfileRepository,
        unitOfWork: TypeOrmUnitOfWork,
        audit: AuditWriter,
      ) => new ProfileProvisionerService(buyers, sellers, unitOfWork, audit),
    },
  ],
  exports: [PROFILE_PROVISIONER],
})
export class ProfileProvisioningModule {}
