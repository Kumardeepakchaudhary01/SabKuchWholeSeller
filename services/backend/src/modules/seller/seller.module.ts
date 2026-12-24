import { Module } from '@nestjs/common';

import { DatabaseModule } from '../../infrastructure/database/database.module';
import { TypeOrmDocumentObjectRepository } from '../../infrastructure/database/repositories/typeorm-document.repository';
import { TypeOrmSellerOnboardingRepository } from '../../infrastructure/database/repositories/typeorm-seller-onboarding.repository';
import { TypeOrmSellerProfileRepository } from '../../infrastructure/database/repositories/typeorm-seller-profile.repository';
import { TypeOrmVerificationCaseRepository } from '../../infrastructure/database/repositories/typeorm-compliance.repository';
import { TypeOrmUnitOfWork } from '../../infrastructure/database/typeorm-unit-of-work';
import { DocumentModule } from '../document/document.module';
import { KMS_ENVELOPE, type KmsEnvelopePort } from '../document/domain/document.ports';
import { DOCUMENT_OBJECT_REPOSITORY } from '../document/domain/document.types';
import { VERIFICATION_CASE_REPOSITORY } from '../compliance/domain/compliance.types';
import { AuditWriter } from '../platform/application/audit-writer.service';
import { OutboxRecorder } from '../platform/application/outbox-recorder.service';
import { PlatformModule } from '../platform/platform.module';
import {
  GetSellerProfileUseCase,
  UpdateSellerProfileUseCase,
} from './application/seller-profile.use-cases';
import {
  CreateBankChangeRequestUseCase,
  GetSellerOnboardingUseCase,
  SubmitSellerOnboardingUseCase,
  UpdateSellerOnboardingUseCase,
} from './application/seller-onboarding.use-cases';
import { SELLER_ONBOARDING_REPOSITORY } from './domain/onboarding.types';
import { SELLER_PROFILE_REPOSITORY } from './domain/seller.types';
import { SellerController } from './presentation/seller.controller';
import { SellerOnboardingController } from './presentation/seller-onboarding.controller';

@Module({
  imports: [DatabaseModule, PlatformModule, DocumentModule],
  controllers: [SellerController, SellerOnboardingController],
  providers: [
    TypeOrmSellerProfileRepository,
    TypeOrmSellerOnboardingRepository,
    TypeOrmDocumentObjectRepository,
    TypeOrmVerificationCaseRepository,
    {
      provide: SELLER_PROFILE_REPOSITORY,
      useExisting: TypeOrmSellerProfileRepository,
    },
    { provide: SELLER_ONBOARDING_REPOSITORY, useExisting: TypeOrmSellerOnboardingRepository },
    { provide: DOCUMENT_OBJECT_REPOSITORY, useExisting: TypeOrmDocumentObjectRepository },
    { provide: VERIFICATION_CASE_REPOSITORY, useExisting: TypeOrmVerificationCaseRepository },
    {
      provide: GetSellerProfileUseCase,
      inject: [SELLER_PROFILE_REPOSITORY, TypeOrmUnitOfWork],
      useFactory: (profiles: TypeOrmSellerProfileRepository, unitOfWork: TypeOrmUnitOfWork) =>
        new GetSellerProfileUseCase(profiles, unitOfWork),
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
    {
      provide: GetSellerOnboardingUseCase,
      inject: [
        SELLER_PROFILE_REPOSITORY,
        SELLER_ONBOARDING_REPOSITORY,
        DOCUMENT_OBJECT_REPOSITORY,
        VERIFICATION_CASE_REPOSITORY,
        TypeOrmUnitOfWork,
      ],
      useFactory: (
        profiles: TypeOrmSellerProfileRepository,
        onboarding: TypeOrmSellerOnboardingRepository,
        documents: TypeOrmDocumentObjectRepository,
        cases: TypeOrmVerificationCaseRepository,
        unitOfWork: TypeOrmUnitOfWork,
      ) => new GetSellerOnboardingUseCase(profiles, onboarding, documents, cases, unitOfWork),
    },
    {
      provide: UpdateSellerOnboardingUseCase,
      inject: [
        SELLER_PROFILE_REPOSITORY,
        SELLER_ONBOARDING_REPOSITORY,
        KMS_ENVELOPE,
        TypeOrmUnitOfWork,
        AuditWriter,
      ],
      useFactory: (
        profiles: TypeOrmSellerProfileRepository,
        onboarding: TypeOrmSellerOnboardingRepository,
        kms: KmsEnvelopePort,
        unitOfWork: TypeOrmUnitOfWork,
        audit: AuditWriter,
      ) => new UpdateSellerOnboardingUseCase(profiles, onboarding, kms, unitOfWork, audit),
    },
    {
      provide: SubmitSellerOnboardingUseCase,
      inject: [
        SELLER_PROFILE_REPOSITORY,
        SELLER_ONBOARDING_REPOSITORY,
        DOCUMENT_OBJECT_REPOSITORY,
        VERIFICATION_CASE_REPOSITORY,
        TypeOrmUnitOfWork,
        AuditWriter,
        OutboxRecorder,
      ],
      useFactory: (
        profiles: TypeOrmSellerProfileRepository,
        onboarding: TypeOrmSellerOnboardingRepository,
        documents: TypeOrmDocumentObjectRepository,
        cases: TypeOrmVerificationCaseRepository,
        unitOfWork: TypeOrmUnitOfWork,
        audit: AuditWriter,
        outbox: OutboxRecorder,
      ) =>
        new SubmitSellerOnboardingUseCase(
          profiles,
          onboarding,
          documents,
          cases,
          unitOfWork,
          audit,
          outbox,
        ),
    },
    {
      provide: CreateBankChangeRequestUseCase,
      inject: [
        SELLER_PROFILE_REPOSITORY,
        SELLER_ONBOARDING_REPOSITORY,
        KMS_ENVELOPE,
        TypeOrmUnitOfWork,
        AuditWriter,
      ],
      useFactory: (
        profiles: TypeOrmSellerProfileRepository,
        onboarding: TypeOrmSellerOnboardingRepository,
        kms: KmsEnvelopePort,
        unitOfWork: TypeOrmUnitOfWork,
        audit: AuditWriter,
      ) => new CreateBankChangeRequestUseCase(profiles, onboarding, kms, unitOfWork, audit),
    },
  ],
})
export class SellerModule {}
