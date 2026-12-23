import { Module } from '@nestjs/common';

import { DatabaseModule } from '../../infrastructure/database/database.module';
import { TypeOrmSellerProfileRepository } from '../../infrastructure/database/repositories/typeorm-seller-profile.repository';
import { TypeOrmUnitOfWork } from '../../infrastructure/database/typeorm-unit-of-work';
import { AuditWriter } from '../platform/application/audit-writer.service';
import { PlatformModule } from '../platform/platform.module';
import {
  GetSellerProfileUseCase,
  UpdateSellerProfileUseCase,
} from './application/seller-profile.use-cases';
import { SELLER_PROFILE_REPOSITORY } from './domain/seller.types';
import { SellerController } from './presentation/seller.controller';

@Module({
  imports: [DatabaseModule, PlatformModule],
  controllers: [SellerController],
  providers: [
    TypeOrmSellerProfileRepository,
    {
      provide: SELLER_PROFILE_REPOSITORY,
      useExisting: TypeOrmSellerProfileRepository,
    },
    {
      provide: GetSellerProfileUseCase,
      inject: [SELLER_PROFILE_REPOSITORY, TypeOrmUnitOfWork, AuditWriter],
      useFactory: (
        profiles: TypeOrmSellerProfileRepository,
        unitOfWork: TypeOrmUnitOfWork,
        audit: AuditWriter,
      ) => new GetSellerProfileUseCase(profiles, unitOfWork, audit),
    },
    {
      provide: UpdateSellerProfileUseCase,
      inject: [SELLER_PROFILE_REPOSITORY, TypeOrmUnitOfWork, AuditWriter],
      useFactory: (
        profiles: TypeOrmSellerProfileRepository,
        unitOfWork: TypeOrmUnitOfWork,
        audit: AuditWriter,
      ) => new UpdateSellerProfileUseCase(profiles, unitOfWork, audit),
    },
  ],
})
export class SellerModule {}
