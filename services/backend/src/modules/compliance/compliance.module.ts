import { Module } from '@nestjs/common';

import { DatabaseModule } from '../../infrastructure/database/database.module';
import { TypeOrmDocumentObjectRepository } from '../../infrastructure/database/repositories/typeorm-document.repository';
import { TypeOrmSellerOnboardingRepository } from '../../infrastructure/database/repositories/typeorm-seller-onboarding.repository';
import { TypeOrmSellerProfileRepository } from '../../infrastructure/database/repositories/typeorm-seller-profile.repository';
import { TypeOrmVerificationCaseRepository } from '../../infrastructure/database/repositories/typeorm-compliance.repository';
import { TypeOrmUnitOfWork } from '../../infrastructure/database/typeorm-unit-of-work';
import { DocumentModule } from '../document/document.module';
import { DOCUMENT_OBJECT_REPOSITORY } from '../document/domain/document.types';
import { IdentityAdminService } from '../identity/application/identity-admin.service';
import { IdentityModule } from '../identity/identity.module';
import { AuditWriter } from '../platform/application/audit-writer.service';
import { OutboxRecorder } from '../platform/application/outbox-recorder.service';
import { PlatformModule } from '../platform/platform.module';
import { SELLER_ONBOARDING_REPOSITORY } from '../seller/domain/onboarding.types';
import { SELLER_PROFILE_REPOSITORY } from '../seller/domain/seller.types';
import {
  GetAdminSellerUseCase,
  ListAdminSellersUseCase,
  ReviewSellerUseCase,
} from './application/admin-review.use-cases';
import { VERIFICATION_CASE_REPOSITORY } from './domain/compliance.types';
import { AdminReviewController } from './presentation/admin-review.controller';

@Module({
  imports: [DatabaseModule, PlatformModule, IdentityModule, DocumentModule],
  controllers: [AdminReviewController],
  providers: [
    TypeOrmSellerProfileRepository,
    TypeOrmSellerOnboardingRepository,
    TypeOrmVerificationCaseRepository,
    TypeOrmDocumentObjectRepository,
    { provide: SELLER_PROFILE_REPOSITORY, useExisting: TypeOrmSellerProfileRepository },
    { provide: SELLER_ONBOARDING_REPOSITORY, useExisting: TypeOrmSellerOnboardingRepository },
    { provide: VERIFICATION_CASE_REPOSITORY, useExisting: TypeOrmVerificationCaseRepository },
    { provide: DOCUMENT_OBJECT_REPOSITORY, useExisting: TypeOrmDocumentObjectRepository },
    {
      provide: ListAdminSellersUseCase,
      inject: [SELLER_ONBOARDING_REPOSITORY, TypeOrmUnitOfWork],
      useFactory: (onboarding: TypeOrmSellerOnboardingRepository, unitOfWork: TypeOrmUnitOfWork) =>
        new ListAdminSellersUseCase(onboarding, unitOfWork),
    },
    {
      provide: GetAdminSellerUseCase,
      inject: [
        SELLER_PROFILE_REPOSITORY,
        SELLER_ONBOARDING_REPOSITORY,
        DOCUMENT_OBJECT_REPOSITORY,
        VERIFICATION_CASE_REPOSITORY,
        TypeOrmUnitOfWork,
        AuditWriter,
      ],
      useFactory: (
        profiles: TypeOrmSellerProfileRepository,
        onboarding: TypeOrmSellerOnboardingRepository,
        documents: TypeOrmDocumentObjectRepository,
        cases: TypeOrmVerificationCaseRepository,
        unitOfWork: TypeOrmUnitOfWork,
        audit: AuditWriter,
      ) => new GetAdminSellerUseCase(profiles, onboarding, documents, cases, unitOfWork, audit),
    },
    {
      provide: ReviewSellerUseCase,
      inject: [
        SELLER_PROFILE_REPOSITORY,
        VERIFICATION_CASE_REPOSITORY,
        IdentityAdminService,
        TypeOrmUnitOfWork,
        AuditWriter,
        OutboxRecorder,
      ],
      useFactory: (
        profiles: TypeOrmSellerProfileRepository,
        cases: TypeOrmVerificationCaseRepository,
        identityAdmin: IdentityAdminService,
        unitOfWork: TypeOrmUnitOfWork,
        audit: AuditWriter,
        outbox: OutboxRecorder,
      ) => new ReviewSellerUseCase(profiles, cases, identityAdmin, unitOfWork, audit, outbox),
    },
  ],
  exports: [VERIFICATION_CASE_REPOSITORY],
})
export class ComplianceModule {}
