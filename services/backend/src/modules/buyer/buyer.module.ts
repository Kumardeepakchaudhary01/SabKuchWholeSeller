import { Module } from '@nestjs/common';

import { DatabaseModule } from '../../infrastructure/database/database.module';
import { TypeOrmBuyerProfileRepository } from '../../infrastructure/database/repositories/typeorm-buyer-profile.repository';
import { TypeOrmUnitOfWork } from '../../infrastructure/database/typeorm-unit-of-work';
import { AuditWriter } from '../platform/application/audit-writer.service';
import { PlatformModule } from '../platform/platform.module';
import {
  GetBuyerProfileUseCase,
  UpdateBuyerProfileUseCase,
} from './application/buyer-profile.use-cases';
import { BUYER_PROFILE_REPOSITORY } from './domain/buyer.types';
import { BuyerController } from './presentation/buyer.controller';

@Module({
  imports: [DatabaseModule, PlatformModule],
  controllers: [BuyerController],
  providers: [
    TypeOrmBuyerProfileRepository,
    {
      provide: BUYER_PROFILE_REPOSITORY,
      useExisting: TypeOrmBuyerProfileRepository,
    },
    {
      provide: GetBuyerProfileUseCase,
      inject: [BUYER_PROFILE_REPOSITORY, TypeOrmUnitOfWork, AuditWriter],
      useFactory: (
        profiles: TypeOrmBuyerProfileRepository,
        unitOfWork: TypeOrmUnitOfWork,
        audit: AuditWriter,
      ) => new GetBuyerProfileUseCase(profiles, unitOfWork, audit),
    },
    {
      provide: UpdateBuyerProfileUseCase,
      inject: [BUYER_PROFILE_REPOSITORY, TypeOrmUnitOfWork, AuditWriter],
      useFactory: (
        profiles: TypeOrmBuyerProfileRepository,
        unitOfWork: TypeOrmUnitOfWork,
        audit: AuditWriter,
      ) => new UpdateBuyerProfileUseCase(profiles, unitOfWork, audit),
    },
  ],
})
export class BuyerModule {}
