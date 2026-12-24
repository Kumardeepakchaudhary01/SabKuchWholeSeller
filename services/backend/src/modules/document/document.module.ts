import { Module } from '@nestjs/common';

import { AppConfigService } from '../../config/app-config.service';
import { DatabaseModule } from '../../infrastructure/database/database.module';
import {
  TypeOrmDocumentObjectRepository,
  TypeOrmUploadSessionRepository,
} from '../../infrastructure/database/repositories/typeorm-document.repository';
import { TypeOrmSellerProfileRepository } from '../../infrastructure/database/repositories/typeorm-seller-profile.repository';
import { TypeOrmUnitOfWork } from '../../infrastructure/database/typeorm-unit-of-work';
import { AuditWriter } from '../platform/application/audit-writer.service';
import { OutboxRecorder } from '../platform/application/outbox-recorder.service';
import { PlatformModule } from '../platform/platform.module';
import { SELLER_PROFILE_REPOSITORY } from '../seller/domain/seller.types';
import {
  CompleteUploadUseCase,
  CreateDocumentViewUrlUseCase,
  CreateUploadSessionUseCase,
  GetUploadStatusUseCase,
} from './application/document-upload.use-cases';
import { KMS_ENVELOPE, MALWARE_SCANNER, OBJECT_STORAGE } from './domain/document.ports';
import { DOCUMENT_OBJECT_REPOSITORY, UPLOAD_SESSION_REPOSITORY } from './domain/document.types';
import { FixtureMalwareScanner } from './infrastructure/fixture-malware-scanner';
import { deriveLocalMasterKey, LocalKmsEnvelope } from './infrastructure/local-kms-envelope';
import { LocalstackS3Storage } from './infrastructure/localstack-s3-storage';
import { MemoryObjectStorage } from './infrastructure/memory-object-storage';
import { DocumentController } from './presentation/document.controller';

const memoryStorage = new MemoryObjectStorage();

@Module({
  imports: [DatabaseModule, PlatformModule],
  controllers: [DocumentController],
  providers: [
    TypeOrmSellerProfileRepository,
    TypeOrmUploadSessionRepository,
    TypeOrmDocumentObjectRepository,
    { provide: SELLER_PROFILE_REPOSITORY, useExisting: TypeOrmSellerProfileRepository },
    { provide: UPLOAD_SESSION_REPOSITORY, useExisting: TypeOrmUploadSessionRepository },
    { provide: DOCUMENT_OBJECT_REPOSITORY, useExisting: TypeOrmDocumentObjectRepository },
    {
      provide: OBJECT_STORAGE,
      inject: [AppConfigService],
      useFactory: (config: AppConfigService) => {
        if (config.documentStorageAdapter === 's3') {
          if (
            !config.s3Endpoint ||
            !config.s3QuarantineBucket ||
            !config.s3CleanBucket ||
            !config.awsAccessKeyId ||
            !config.awsSecretAccessKey
          ) {
            throw new Error('S3 document storage is not fully configured.');
          }
          return new LocalstackS3Storage({
            endpoint: config.s3Endpoint,
            region: config.awsRegion,
            accessKeyId: config.awsAccessKeyId,
            secretAccessKey: config.awsSecretAccessKey,
            quarantineBucket: config.s3QuarantineBucket,
            cleanBucket: config.s3CleanBucket,
          });
        }
        return memoryStorage;
      },
    },
    {
      provide: KMS_ENVELOPE,
      inject: [AppConfigService],
      useFactory: (config: AppConfigService) =>
        new LocalKmsEnvelope(deriveLocalMasterKey(config.documentLocalMasterKey)),
    },
    { provide: MALWARE_SCANNER, useClass: FixtureMalwareScanner },
    {
      provide: CreateUploadSessionUseCase,
      inject: [
        SELLER_PROFILE_REPOSITORY,
        UPLOAD_SESSION_REPOSITORY,
        DOCUMENT_OBJECT_REPOSITORY,
        OBJECT_STORAGE,
        TypeOrmUnitOfWork,
        AuditWriter,
      ],
      useFactory: (
        profiles: TypeOrmSellerProfileRepository,
        sessions: TypeOrmUploadSessionRepository,
        documents: TypeOrmDocumentObjectRepository,
        storage: MemoryObjectStorage | LocalstackS3Storage,
        unitOfWork: TypeOrmUnitOfWork,
        audit: AuditWriter,
      ) =>
        new CreateUploadSessionUseCase(profiles, sessions, documents, storage, unitOfWork, audit),
    },
    {
      provide: CompleteUploadUseCase,
      inject: [
        SELLER_PROFILE_REPOSITORY,
        UPLOAD_SESSION_REPOSITORY,
        DOCUMENT_OBJECT_REPOSITORY,
        OBJECT_STORAGE,
        MALWARE_SCANNER,
        TypeOrmUnitOfWork,
        AuditWriter,
        OutboxRecorder,
      ],
      useFactory: (
        profiles: TypeOrmSellerProfileRepository,
        sessions: TypeOrmUploadSessionRepository,
        documents: TypeOrmDocumentObjectRepository,
        storage: MemoryObjectStorage | LocalstackS3Storage,
        scanner: FixtureMalwareScanner,
        unitOfWork: TypeOrmUnitOfWork,
        audit: AuditWriter,
        outbox: OutboxRecorder,
      ) =>
        new CompleteUploadUseCase(
          profiles,
          sessions,
          documents,
          storage,
          scanner,
          unitOfWork,
          audit,
          outbox,
        ),
    },
    {
      provide: GetUploadStatusUseCase,
      inject: [
        SELLER_PROFILE_REPOSITORY,
        UPLOAD_SESSION_REPOSITORY,
        DOCUMENT_OBJECT_REPOSITORY,
        TypeOrmUnitOfWork,
      ],
      useFactory: (
        profiles: TypeOrmSellerProfileRepository,
        sessions: TypeOrmUploadSessionRepository,
        documents: TypeOrmDocumentObjectRepository,
        unitOfWork: TypeOrmUnitOfWork,
      ) => new GetUploadStatusUseCase(profiles, sessions, documents, unitOfWork),
    },
    {
      provide: CreateDocumentViewUrlUseCase,
      inject: [DOCUMENT_OBJECT_REPOSITORY, OBJECT_STORAGE, TypeOrmUnitOfWork, AuditWriter],
      useFactory: (
        documents: TypeOrmDocumentObjectRepository,
        storage: MemoryObjectStorage | LocalstackS3Storage,
        unitOfWork: TypeOrmUnitOfWork,
        audit: AuditWriter,
      ) => new CreateDocumentViewUrlUseCase(documents, storage, unitOfWork, audit),
    },
  ],
  exports: [OBJECT_STORAGE, KMS_ENVELOPE, DOCUMENT_OBJECT_REPOSITORY, CreateDocumentViewUrlUseCase],
})
export class DocumentModule {}
