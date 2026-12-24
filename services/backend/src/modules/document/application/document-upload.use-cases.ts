import { createUuidV7 } from '@sabkuch/domain-kernel';

import type { TypeOrmUnitOfWork } from '../../../infrastructure/database/typeorm-unit-of-work';
import { forbidden } from '../../identity/application/auth-exceptions';
import type { RequestPrincipal } from '../../identity/domain/identity.types';
import type { AuditWriter } from '../../platform/application/audit-writer.service';
import type { OutboxRecorder } from '../../platform/application/outbox-recorder.service';
import type { ProfileAuditContext } from '../../buyer/application/buyer-profile.use-cases';
import { assertOnboardingEditable } from '../../seller/domain/onboarding-lifecycle';
import type { SellerProfileRepository } from '../../seller/domain/seller.types';
import { isApplicableEvidence } from '../domain/document-evidence';
import {
  buildCleanObjectKey,
  buildObjectKey,
  sanitizeOriginalFilename,
  validateUploadedFile,
} from '../domain/file-validation';
import type { MalwareScannerPort, ObjectStoragePort } from '../domain/document.ports';
import type {
  DocumentObjectRecord,
  DocumentObjectRepository,
  DocumentType,
  UploadSessionRecord,
  UploadSessionRepository,
} from '../domain/document.types';
import { documentError } from './document-errors';

const UPLOAD_TTL_SECONDS = 300;
const VIEW_TTL_SECONDS = 120;
const SCAN_TIMEOUT_MS = 10_000;

export class CreateUploadSessionUseCase {
  constructor(
    private readonly profiles: SellerProfileRepository,
    private readonly sessions: UploadSessionRepository,
    private readonly documents: DocumentObjectRepository,
    private readonly storage: ObjectStoragePort,
    private readonly unitOfWork: TypeOrmUnitOfWork,
    private readonly audit: AuditWriter,
  ) {}

  async execute(
    principal: RequestPrincipal,
    input: {
      documentType: DocumentType;
      originalFilename: string;
      declaredMime: string;
      declaredSizeBytes: number;
      declaredChecksumSha256: string;
      replacesDocumentId?: string;
    },
    context: ProfileAuditContext,
  ) {
    const seller = await resolveOwnSeller(this.unitOfWork, this.profiles, principal);
    try {
      assertOnboardingEditable(seller.lifecycleState);
    } catch {
      throw documentError(
        'ONBOARDING.NOT_EDITABLE',
        409,
        'Onboarding cannot be edited in the current state.',
      );
    }
    let filename: string;
    try {
      filename = sanitizeOriginalFilename(input.originalFilename);
    } catch {
      throw documentError('DOCUMENT.UNSAFE_FILENAME', 400, 'The file name is not allowed.');
    }
    if (input.declaredSizeBytes <= 0) {
      throw documentError('DOCUMENT.EMPTY_FILE', 400, 'The file is empty.');
    }

    const replacesDocumentId = input.replacesDocumentId ?? null;
    await this.unitOfWork.runInTransaction(async () => {
      await this.unitOfWork.setTenantContext({
        userId: principal.userId,
        actorRef: principal.userId,
        sellerId: seller.sellerId,
      });
      await this.assertReplacementTarget(seller.sellerId, input.documentType, replacesDocumentId);
    });

    const now = new Date();
    const uploadId = createUuidV7(now.getTime());
    const objectKey = buildObjectKey(seller.sellerId, uploadId);
    const session: UploadSessionRecord = {
      uploadId,
      sellerId: seller.sellerId,
      userId: seller.userId,
      documentType: input.documentType,
      objectKey,
      declaredMime: input.declaredMime,
      declaredSizeBytes: input.declaredSizeBytes,
      declaredChecksumSha256: input.declaredChecksumSha256.toLowerCase(),
      originalFilename: filename,
      replacesDocumentId,
      status: 'CREATED',
      expiresAt: new Date(now.getTime() + UPLOAD_TTL_SECONDS * 1000),
      version: 1,
      createdAt: now,
      updatedAt: now,
    };

    const uploadUrl = await this.storage.createUploadUrl({
      bucket: 'quarantine',
      objectKey,
      contentType: input.declaredMime,
      expiresInSeconds: UPLOAD_TTL_SECONDS,
    });

    await this.unitOfWork.runInTransaction(async () => {
      await this.unitOfWork.setTenantContext({
        userId: principal.userId,
        actorRef: principal.userId,
        sellerId: seller.sellerId,
      });
      await this.assertReplacementTarget(seller.sellerId, input.documentType, replacesDocumentId);
      await this.sessions.insert(session);
      await this.audit.append({
        eventType: 'document.upload.session_created',
        actorId: principal.userId,
        actorRole: 'SELLER',
        action: 'CREATE',
        targetType: 'document.upload_session',
        targetId: uploadId,
        tenantId: seller.sellerId,
        purposeCode: 'SELLER_DOCUMENT',
        reasonCode: 'UPLOAD_SESSION_CREATED',
        requestId: context.requestId,
        correlationId: context.correlationId,
        traceId: context.traceId,
        outcome: 'SUCCESS',
      });
    });

    return {
      uploadId,
      uploadUrl,
      expiresAt: session.expiresAt.toISOString(),
      objectKey,
    };
  }

  private async assertReplacementTarget(
    sellerId: string,
    documentType: DocumentType,
    replacesDocumentId: string | null,
  ): Promise<void> {
    const existing = (await this.documents.listBySellerId(sellerId)).filter(
      (document) => document.documentType === documentType,
    );
    if (!replacesDocumentId) {
      if (existing.length > 0) {
        throw documentError(
          'DOCUMENT.REPLACEMENT_REQUIRED',
          409,
          'A replacement must target the existing document for this category.',
        );
      }
      return;
    }
    const target = await this.documents.findById(replacesDocumentId);
    if (!target || target.sellerId !== sellerId) {
      throw documentError('RESOURCE.NOT_FOUND', 404, 'The requested resource was not found.');
    }
    if (target.documentType !== documentType) {
      throw documentError(
        'DOCUMENT.CATEGORY_MISMATCH',
        409,
        'A replacement must keep the original document category.',
      );
    }
    if (target.evidenceState === 'SUPERSEDED') {
      throw documentError(
        'DOCUMENT.ALREADY_SUPERSEDED',
        409,
        'The targeted document has already been superseded.',
      );
    }
  }
}

export class CompleteUploadUseCase {
  constructor(
    private readonly profiles: SellerProfileRepository,
    private readonly sessions: UploadSessionRepository,
    private readonly documents: DocumentObjectRepository,
    private readonly storage: ObjectStoragePort,
    private readonly scanner: MalwareScannerPort,
    private readonly unitOfWork: TypeOrmUnitOfWork,
    private readonly audit: AuditWriter,
    private readonly outbox: OutboxRecorder,
  ) {}

  async execute(principal: RequestPrincipal, uploadId: string, context: ProfileAuditContext) {
    const seller = await resolveOwnSeller(this.unitOfWork, this.profiles, principal);
    const session = await this.unitOfWork.runInTransaction(async () => {
      await this.unitOfWork.setTenantContext({
        userId: principal.userId,
        actorRef: principal.userId,
        sellerId: seller.sellerId,
      });
      return this.sessions.findById(uploadId);
    });
    if (!session || session.sellerId !== seller.sellerId) {
      throw documentError('RESOURCE.NOT_FOUND', 404, 'The requested resource was not found.');
    }
    if (session.status === 'COMPLETED') {
      const existing = await this.unitOfWork.runInTransaction(async () => {
        await this.unitOfWork.setTenantContext({
          userId: principal.userId,
          actorRef: principal.userId,
          sellerId: seller.sellerId,
        });
        return this.documents.findByUploadId(uploadId);
      });
      if (!existing) {
        throw documentError('DOCUMENT.INCOMPLETE', 409, 'The upload is not complete.');
      }
      if (existing.scanState === 'PENDING' || existing.scanState === 'SCANNING') {
        const stored = await this.storage.getObject('quarantine', session.objectKey);
        if (!stored) {
          throw documentError(
            'DOCUMENT.STORAGE_UNVERIFIED',
            409,
            'The uploaded object could not be verified.',
          );
        }
        return toDocumentResponse(
          await this.scanDocument(existing, stored.body, context, principal.userId),
        );
      }
      if (
        existing.scanState === 'CLEAN' &&
        existing.storageState === 'CLEAN' &&
        existing.evidenceState === 'INACTIVE'
      ) {
        return toDocumentResponse(await this.activateEvidence(existing, context, principal.userId));
      }
      return toDocumentResponse(existing);
    }
    if (session.expiresAt.getTime() <= Date.now() || session.status !== 'CREATED') {
      throw documentError('DOCUMENT.UPLOAD_EXPIRED', 409, 'The upload authorization has expired.');
    }

    const stored = await this.storage.getObject('quarantine', session.objectKey);
    if (!stored) {
      throw documentError(
        'DOCUMENT.STORAGE_UNVERIFIED',
        409,
        'The uploaded object could not be verified.',
      );
    }

    let validated;
    try {
      validated = validateUploadedFile({
        originalFilename: session.originalFilename,
        declaredMime: session.declaredMime,
        declaredSizeBytes: session.declaredSizeBytes,
        declaredChecksumSha256: session.declaredChecksumSha256,
        body: stored.body,
      });
    } catch (error) {
      await this.rejectSession(principal, seller.sellerId, session, context, error);
      throw mapValidationError(error);
    }

    const now = new Date();
    const document: DocumentObjectRecord = {
      documentId: createUuidV7(now.getTime()),
      uploadId: session.uploadId,
      sellerId: seller.sellerId,
      userId: seller.userId,
      documentType: session.documentType,
      quarantineObjectKey: session.objectKey,
      cleanObjectKey: null,
      checksumSha256: validated.checksumSha256,
      mimeType: validated.mimeType,
      sizeBytes: validated.sizeBytes,
      scanState: 'PENDING',
      storageState: 'QUARANTINED',
      evidenceState: 'INACTIVE',
      replacesDocumentId: session.replacesDocumentId,
      supersededByDocumentId: null,
      version: 1,
      createdAt: now,
      updatedAt: now,
    };

    await this.unitOfWork.runInTransaction(async () => {
      await this.unitOfWork.setTenantContext({
        userId: principal.userId,
        actorRef: principal.userId,
        sellerId: seller.sellerId,
      });
      await this.sessions.update({
        ...session,
        status: 'COMPLETED',
        version: session.version + 1,
        updatedAt: now,
      });
      await this.documents.insert(document);
      await this.audit.append({
        eventType: 'document.upload.completed',
        actorId: principal.userId,
        actorRole: 'SELLER',
        action: 'COMPLETE',
        targetType: 'document.document_object',
        targetId: document.documentId,
        tenantId: seller.sellerId,
        purposeCode: 'SELLER_DOCUMENT',
        reasonCode: 'UPLOAD_COMPLETED',
        requestId: context.requestId,
        correlationId: context.correlationId,
        traceId: context.traceId,
        outcome: 'SUCCESS',
      });
      await this.outbox.record({
        eventType: 'upload.completed',
        schemaVersion: 1,
        occurredAt: now,
        recordedAt: now,
        aggregateType: 'document.document_object',
        aggregateId: document.documentId,
        aggregateVersion: 1,
        correlationId: context.correlationId,
        tenantId: seller.sellerId,
        actorRef: principal.userId,
        producer: 'document',
        payload: { documentId: document.documentId, sellerId: seller.sellerId },
      });
    });

    const scanned = await this.scanDocument(document, stored.body, context, principal.userId);
    return toDocumentResponse(scanned);
  }

  private async scanDocument(
    document: DocumentObjectRecord,
    body: Buffer,
    context: ProfileAuditContext,
    actorId: string,
  ): Promise<DocumentObjectRecord> {
    let verdict: 'CLEAN' | 'REJECTED' | 'FAILED' = 'FAILED';
    try {
      const scanned = await withTimeout(
        this.scanner.scan({
          objectKey: document.quarantineObjectKey,
          body,
          checksumSha256: document.checksumSha256,
        }),
        SCAN_TIMEOUT_MS,
      );
      verdict = scanned.verdict;
    } catch {
      verdict = 'FAILED';
    }
    const now = new Date();
    let next: DocumentObjectRecord = {
      ...document,
      scanState: verdict === 'CLEAN' ? 'CLEAN' : verdict === 'FAILED' ? 'FAILED' : 'REJECTED',
      storageState: verdict === 'CLEAN' ? 'QUARANTINED' : 'REJECTED',
      version: document.version + 1,
      updatedAt: now,
    };

    if (verdict === 'CLEAN') {
      try {
        const cleanKey = buildCleanObjectKey(document.sellerId, document.documentId);
        await this.storage.copyToClean(document.quarantineObjectKey, cleanKey);
        next = { ...next, cleanObjectKey: cleanKey, storageState: 'CLEAN' };
      } catch {
        next = {
          ...next,
          scanState: 'FAILED',
          storageState: 'REJECTED',
          cleanObjectKey: null,
        };
      }
    }

    await this.unitOfWork.runInTransaction(async () => {
      await this.unitOfWork.setTenantContext({
        userId: document.userId,
        actorRef: actorId,
        sellerId: document.sellerId,
      });
      await this.documents.update(next);
      await this.audit.append({
        eventType: 'document.scan.completed',
        actorId,
        actorRole: 'SELLER',
        action: 'SCAN',
        targetType: 'document.document_object',
        targetId: document.documentId,
        tenantId: document.sellerId,
        purposeCode: 'SELLER_DOCUMENT',
        reasonCode: next.scanState,
        requestId: context.requestId,
        correlationId: context.correlationId,
        traceId: context.traceId,
        outcome: next.scanState === 'CLEAN' ? 'SUCCESS' : 'FAILURE',
      });
    });
    if (next.scanState === 'CLEAN' && next.storageState === 'CLEAN') {
      return this.activateEvidence(next, context, actorId);
    }
    return next;
  }

  private async activateEvidence(
    document: DocumentObjectRecord,
    context: ProfileAuditContext,
    actorId: string,
  ): Promise<DocumentObjectRecord> {
    return this.unitOfWork.runInTransaction(async () => {
      await this.unitOfWork.setTenantContext({
        userId: document.userId,
        actorRef: actorId,
        sellerId: document.sellerId,
      });
      const locked = await this.documents.lockCategory(document.sellerId, document.documentType);
      const current = locked.find((item) => item.documentId === document.documentId);
      if (!current) {
        throw documentError('RESOURCE.NOT_FOUND', 404, 'The requested resource was not found.');
      }
      if (current.evidenceState === 'ACTIVE') {
        return current;
      }
      if (
        current.scanState !== 'CLEAN' ||
        current.storageState !== 'CLEAN' ||
        !current.cleanObjectKey
      ) {
        return current;
      }
      if (current.evidenceState === 'SUPERSEDED') {
        throw documentError(
          'DOCUMENT.ALREADY_SUPERSEDED',
          409,
          'The targeted document has already been superseded.',
        );
      }

      const now = new Date();
      if (current.replacesDocumentId) {
        const target = locked.find((item) => item.documentId === current.replacesDocumentId);
        if (!target || target.sellerId !== current.sellerId) {
          throw documentError('RESOURCE.NOT_FOUND', 404, 'The requested resource was not found.');
        }
        if (target.documentType !== current.documentType) {
          throw documentError(
            'DOCUMENT.CATEGORY_MISMATCH',
            409,
            'A replacement must keep the original document category.',
          );
        }
        if (target.evidenceState === 'SUPERSEDED') {
          throw documentError(
            'DOCUMENT.ALREADY_SUPERSEDED',
            409,
            'The targeted document has already been superseded.',
          );
        }
        const active = locked.find((item) => item.evidenceState === 'ACTIVE');
        if (active && active.documentId !== target.documentId) {
          throw documentError(
            'DOCUMENT.ACTIVE_EVIDENCE_EXISTS',
            409,
            'This document category already has active evidence.',
          );
        }
        await this.documents.update({
          ...target,
          evidenceState: 'SUPERSEDED',
          supersededByDocumentId: current.documentId,
          version: target.version + 1,
          updatedAt: now,
        });
        await this.audit.append({
          eventType: 'document.evidence.superseded',
          actorId,
          actorRole: 'SELLER',
          action: 'SUPERSEDE',
          targetType: 'document.document_object',
          targetId: target.documentId,
          tenantId: current.sellerId,
          purposeCode: 'SELLER_DOCUMENT',
          reasonCode: 'DOCUMENT_SUPERSEDED',
          requestId: context.requestId,
          correlationId: context.correlationId,
          traceId: context.traceId,
          outcome: 'SUCCESS',
        });
        await this.outbox.record({
          eventType: 'document.superseded',
          schemaVersion: 1,
          occurredAt: now,
          recordedAt: now,
          aggregateType: 'document.document_object',
          aggregateId: target.documentId,
          aggregateVersion: target.version + 1,
          correlationId: context.correlationId,
          tenantId: current.sellerId,
          actorRef: actorId,
          producer: 'document',
          payload: {
            documentId: target.documentId,
            supersededByDocumentId: current.documentId,
            sellerId: current.sellerId,
          },
        });
      } else if (locked.some((item) => item.evidenceState === 'ACTIVE')) {
        throw documentError(
          'DOCUMENT.ACTIVE_EVIDENCE_EXISTS',
          409,
          'This document category already has active evidence.',
        );
      }

      const activated: DocumentObjectRecord = {
        ...current,
        evidenceState: 'ACTIVE',
        version: current.version + 1,
        updatedAt: now,
      };
      await this.documents.update(activated);
      await this.audit.append({
        eventType: 'document.evidence.activated',
        actorId,
        actorRole: 'SELLER',
        action: 'ACTIVATE',
        targetType: 'document.document_object',
        targetId: current.documentId,
        tenantId: current.sellerId,
        purposeCode: 'SELLER_DOCUMENT',
        reasonCode: 'DOCUMENT_ACTIVATED',
        requestId: context.requestId,
        correlationId: context.correlationId,
        traceId: context.traceId,
        outcome: 'SUCCESS',
      });
      return activated;
    });
  }

  private async rejectSession(
    principal: RequestPrincipal,
    sellerId: string,
    session: UploadSessionRecord,
    context: ProfileAuditContext,
    error: unknown,
  ): Promise<void> {
    await this.unitOfWork.runInTransaction(async () => {
      await this.unitOfWork.setTenantContext({
        userId: principal.userId,
        actorRef: principal.userId,
        sellerId,
      });
      await this.sessions.update({
        ...session,
        status: 'REJECTED',
        version: session.version + 1,
        updatedAt: new Date(),
      });
      await this.audit.append({
        eventType: 'document.upload.rejected',
        actorId: principal.userId,
        actorRole: 'SELLER',
        action: 'REJECT',
        targetType: 'document.upload_session',
        targetId: session.uploadId,
        tenantId: sellerId,
        purposeCode: 'SELLER_DOCUMENT',
        reasonCode: error instanceof Error ? error.message : 'VALIDATION_FAILED',
        requestId: context.requestId,
        correlationId: context.correlationId,
        traceId: context.traceId,
        outcome: 'FAILURE',
      });
    });
  }
}

export class GetUploadStatusUseCase {
  constructor(
    private readonly profiles: SellerProfileRepository,
    private readonly sessions: UploadSessionRepository,
    private readonly documents: DocumentObjectRepository,
    private readonly unitOfWork: TypeOrmUnitOfWork,
  ) {}

  async execute(principal: RequestPrincipal, uploadId: string) {
    const seller = await resolveOwnSeller(this.unitOfWork, this.profiles, principal);
    return this.unitOfWork.runInTransaction(async () => {
      await this.unitOfWork.setTenantContext({
        userId: principal.userId,
        actorRef: principal.userId,
        sellerId: seller.sellerId,
      });
      const session = await this.sessions.findById(uploadId);
      if (!session || session.sellerId !== seller.sellerId) {
        throw documentError('RESOURCE.NOT_FOUND', 404, 'The requested resource was not found.');
      }
      const document = await this.documents.findByUploadId(uploadId);
      return {
        uploadId: session.uploadId,
        status: session.status,
        expiresAt: session.expiresAt.toISOString(),
        document: document ? toDocumentResponse(document) : null,
      };
    });
  }
}

export class CreateDocumentViewUrlUseCase {
  constructor(
    private readonly documents: DocumentObjectRepository,
    private readonly storage: ObjectStoragePort,
    private readonly unitOfWork: TypeOrmUnitOfWork,
    private readonly audit: AuditWriter,
  ) {}

  async execute(
    principal: RequestPrincipal,
    documentId: string,
    sellerId: string,
    context: ProfileAuditContext,
  ) {
    if (principal.identityKind !== 'ADMIN' || !principal.permissions.includes('document.view')) {
      throw forbidden();
    }
    return this.unitOfWork.runInTransaction(async () => {
      await this.unitOfWork.setTenantContext({
        userId: principal.userId,
        actorRef: principal.userId,
        sellerId,
        adminReview: true,
      });
      const document = await this.documents.findById(documentId);
      if (!document || document.sellerId !== sellerId) {
        throw documentError('RESOURCE.NOT_FOUND', 404, 'The requested resource was not found.');
      }
      if (!isApplicableEvidence(document)) {
        throw documentError('DOCUMENT.NOT_CLEAN', 403, 'The document is not available for review.');
      }
      const viewUrl = await this.storage.createViewUrl({
        bucket: 'clean',
        objectKey: document.cleanObjectKey,
        expiresInSeconds: VIEW_TTL_SECONDS,
      });
      await this.audit.append({
        eventType: 'document.view.authorized',
        actorId: principal.userId,
        actorRole: 'ADMIN',
        action: 'VIEW',
        targetType: 'document.document_object',
        targetId: document.documentId,
        tenantId: sellerId,
        purposeCode: 'COMPLIANCE_REVIEW',
        reasonCode: 'DOCUMENT_VIEW',
        requestId: context.requestId,
        correlationId: context.correlationId,
        traceId: context.traceId,
        outcome: 'SUCCESS',
      });
      return {
        documentId: document.documentId,
        viewUrl,
        expiresInSeconds: VIEW_TTL_SECONDS,
        scanState: document.scanState,
      };
    });
  }
}

export async function resolveOwnSeller(
  unitOfWork: TypeOrmUnitOfWork,
  profiles: SellerProfileRepository,
  principal: RequestPrincipal,
  options: { allowRestrictedRead?: boolean } = {},
) {
  if (principal.identityKind !== 'MOBILE' || !principal.sellerGrantActive) {
    throw forbidden();
  }
  return unitOfWork.runInTransaction(async () => {
    await unitOfWork.setTenantContext({
      userId: principal.userId,
      actorRef: principal.userId,
    });
    const profile = await profiles.findByUserId(principal.userId);
    if (!profile) {
      throw documentError('PROFILE.NOT_PROVISIONED', 404, 'The requested resource was not found.');
    }
    if (
      (profile.lifecycleState === 'SUSPENDED' || profile.lifecycleState === 'BLOCKED') &&
      !options.allowRestrictedRead
    ) {
      throw forbidden();
    }
    return profile;
  });
}

function toDocumentResponse(document: DocumentObjectRecord) {
  return {
    documentId: document.documentId,
    uploadId: document.uploadId,
    documentType: document.documentType,
    scanState: document.scanState,
    storageState: document.storageState,
    evidenceState: document.evidenceState,
    replacesDocumentId: document.replacesDocumentId,
    supersededByDocumentId: document.supersededByDocumentId,
    mimeType: document.mimeType,
    sizeBytes: document.sizeBytes,
    checksumSha256: document.checksumSha256,
  };
}

function mapValidationError(error: unknown) {
  const code = error instanceof Error ? error.message : 'VALIDATION_FAILED';
  return documentError(`DOCUMENT.${code}`, 400, 'The uploaded file was rejected.');
}

async function withTimeout<T>(work: Promise<T>, timeoutMs: number): Promise<T> {
  let timer: NodeJS.Timeout | undefined;
  try {
    return await Promise.race([
      work,
      new Promise<T>((_, reject) => {
        timer = setTimeout(() => reject(new Error('SCAN_TIMEOUT')), timeoutMs);
      }),
    ]);
  } finally {
    if (timer) {
      clearTimeout(timer);
    }
  }
}
