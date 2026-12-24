import { createHash } from 'node:crypto';

import { createUuidV7 } from '@sabkuch/domain-kernel';

import { accountSuffix, maskIdentifier } from '../../../common/masking';
import type { TypeOrmUnitOfWork } from '../../../infrastructure/database/typeorm-unit-of-work';
import type { ProfileAuditContext } from '../../buyer/application/buyer-profile.use-cases';
import type { VerificationCaseRepository } from '../../compliance/domain/compliance.types';
import { resolveOwnSeller } from '../../document/application/document-upload.use-cases';
import { documentError } from '../../document/application/document-errors';
import {
  applicableEvidence,
  categoriesMissingCleanEvidence,
} from '../../document/domain/document-evidence';
import type { DocumentObjectRepository } from '../../document/domain/document.types';
import type { KmsEnvelopePort } from '../../document/domain/document.ports';
import { forbidden } from '../../identity/application/auth-exceptions';
import type { RequestPrincipal } from '../../identity/domain/identity.types';
import type { AuditWriter } from '../../platform/application/audit-writer.service';
import type { OutboxRecorder } from '../../platform/application/outbox-recorder.service';
import {
  assertOnboardingEditable,
  assertOnboardingSubmittable,
} from '../domain/onboarding-lifecycle';
import type {
  SellerOnboardingProfileRecord,
  SellerOnboardingRepository,
} from '../domain/onboarding.types';
import type { SellerProfileRepository } from '../domain/seller.types';

export interface OnboardingDraftInput {
  legalName?: string;
  tradeName?: string;
  entityType?: string;
  contactName?: string;
  gstin?: string;
  pan?: string;
  fssaiNumber?: string;
  fssaiExpiresOn?: string;
  registeredAddress?: string;
  pickupAddress?: string;
  agreementsVersion?: string;
  version: number;
}

export class GetSellerOnboardingUseCase {
  constructor(
    private readonly profiles: SellerProfileRepository,
    private readonly onboarding: SellerOnboardingRepository,
    private readonly documents: DocumentObjectRepository,
    private readonly cases: VerificationCaseRepository,
    private readonly unitOfWork: TypeOrmUnitOfWork,
  ) {}

  async execute(principal: RequestPrincipal) {
    const seller = await resolveOwnSeller(this.unitOfWork, this.profiles, principal, {
      allowRestrictedRead: true,
    });
    return this.unitOfWork.runInTransaction(async () => {
      await this.unitOfWork.setTenantContext({
        userId: principal.userId,
        actorRef: principal.userId,
        sellerId: seller.sellerId,
      });
      const profile = await this.onboarding.findProfile(seller.sellerId);
      const beneficiary = await this.onboarding.findActiveBeneficiary(seller.sellerId);
      const documents = await this.documents.listBySellerId(seller.sellerId);
      const verificationCase = await this.cases.findLatestBySellerId(seller.sellerId);
      return toOnboardingResponse(
        seller.sellerId,
        seller.lifecycleState,
        profile,
        beneficiary,
        documents,
        verificationCase,
      );
    });
  }
}

export class UpdateSellerOnboardingUseCase {
  constructor(
    private readonly profiles: SellerProfileRepository,
    private readonly onboarding: SellerOnboardingRepository,
    private readonly kms: KmsEnvelopePort,
    private readonly unitOfWork: TypeOrmUnitOfWork,
    private readonly audit: AuditWriter,
  ) {}

  async execute(
    principal: RequestPrincipal,
    input: OnboardingDraftInput,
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

    return this.unitOfWork.runInTransaction(async () => {
      await this.unitOfWork.setTenantContext({
        userId: principal.userId,
        actorRef: principal.userId,
        sellerId: seller.sellerId,
      });
      const current = await this.onboarding.findProfile(seller.sellerId);
      if (current && current.version !== input.version) {
        throw documentError('RESOURCE.VERSION_CONFLICT', 409, 'The resource version is stale.');
      }
      if (!current && input.version !== 1) {
        throw documentError('RESOURCE.VERSION_CONFLICT', 409, 'The resource version is stale.');
      }

      const now = new Date();
      const next = await buildOnboardingRecord(
        this.kms,
        seller.sellerId,
        seller.userId,
        current,
        input,
        now,
      );
      try {
        await this.onboarding.upsertProfile(next);
      } catch (error) {
        if (error instanceof Error && error.message === 'ONBOARDING_PROFILE_VERSION_CONFLICT') {
          throw documentError('RESOURCE.VERSION_CONFLICT', 409, 'The resource version is stale.');
        }
        throw error;
      }
      await this.audit.append({
        eventType: 'seller.onboarding.updated',
        actorId: principal.userId,
        actorRole: 'SELLER',
        action: 'UPDATE',
        targetType: 'seller.seller_onboarding_profile',
        targetId: seller.sellerId,
        tenantId: seller.sellerId,
        purposeCode: 'SELLER_ONBOARDING',
        reasonCode: 'DRAFT_UPDATE',
        requestId: context.requestId,
        correlationId: context.correlationId,
        traceId: context.traceId,
        outcome: 'SUCCESS',
      });
      return {
        sellerId: seller.sellerId,
        lifecycleState: seller.lifecycleState,
        version: next.version,
        gstinMasked: next.gstinMasked,
        panMasked: next.panMasked,
        gstVerificationStatus: next.gstVerificationStatus,
        panVerificationStatus: next.panVerificationStatus,
        fssaiVerificationStatus: next.fssaiVerificationStatus,
      };
    });
  }
}

export class SubmitSellerOnboardingUseCase {
  constructor(
    private readonly profiles: SellerProfileRepository,
    private readonly onboarding: SellerOnboardingRepository,
    private readonly documents: DocumentObjectRepository,
    private readonly cases: VerificationCaseRepository,
    private readonly unitOfWork: TypeOrmUnitOfWork,
    private readonly audit: AuditWriter,
    private readonly outbox: OutboxRecorder,
  ) {}

  async execute(principal: RequestPrincipal, version: number, context: ProfileAuditContext) {
    const seller = await resolveOwnSeller(this.unitOfWork, this.profiles, principal);
    try {
      assertOnboardingSubmittable(seller.lifecycleState);
    } catch {
      throw documentError(
        'ONBOARDING.INVALID_STATE',
        409,
        'Onboarding cannot be submitted in the current state.',
      );
    }

    return this.unitOfWork.runInTransaction(async () => {
      await this.unitOfWork.setTenantContext({
        userId: principal.userId,
        actorRef: principal.userId,
        sellerId: seller.sellerId,
      });
      const profile = await this.onboarding.findProfile(seller.sellerId);
      if (!profile || profile.version !== version) {
        throw documentError('RESOURCE.VERSION_CONFLICT', 409, 'The resource version is stale.');
      }
      const documents = await this.documents.listBySellerId(seller.sellerId);
      const currentEvidence = applicableEvidence(documents);
      if (currentEvidence.length === 0 || categoriesMissingCleanEvidence(documents).length > 0) {
        throw documentError(
          'ONBOARDING.DOCUMENTS_NOT_CLEAN',
          409,
          'Every applicable document category must have clean active evidence before submission.',
        );
      }

      const now = new Date();
      const nextSeller = {
        ...seller,
        lifecycleState: 'SUBMITTED' as const,
        version: seller.version + 1,
        updatedAt: now,
      };
      await this.profiles.updateLifecycle(nextSeller);
      await this.profiles.appendStatusHistory({
        sellerStatusHistoryId: createUuidV7(now.getTime()),
        sellerId: seller.sellerId,
        priorState: seller.lifecycleState,
        newState: 'SUBMITTED',
        actorUserId: principal.userId,
        reasonCode: 'ONBOARDING_SUBMITTED',
        occurredAt: now,
      });

      let verificationCase = await this.cases.findOpenBySellerId(seller.sellerId);
      if (!verificationCase) {
        verificationCase = {
          caseId: createUuidV7(now.getTime()),
          sellerId: seller.sellerId,
          userId: seller.userId,
          caseState: 'SUBMITTED',
          ruleVersion: 'pending-auth-06',
          assignedReviewerId: null,
          sellerVisibleMessage: null,
          internalNote: null,
          version: 1,
          createdAt: now,
          updatedAt: now,
        };
        await this.cases.insert(verificationCase);
      } else {
        verificationCase = {
          ...verificationCase,
          caseState: 'SUBMITTED',
          version: verificationCase.version + 1,
          updatedAt: now,
        };
        await this.cases.update(verificationCase);
      }

      for (const document of currentEvidence) {
        await this.cases.attachDocument({
          verificationDocumentId: createUuidV7(),
          caseId: verificationCase.caseId,
          documentId: document.documentId,
          sellerId: seller.sellerId,
          userId: seller.userId,
          documentType: document.documentType,
          reviewState: 'ATTACHED',
          createdAt: now,
        });
      }

      await this.audit.append({
        eventType: 'seller.onboarding.submitted',
        actorId: principal.userId,
        actorRole: 'SELLER',
        action: 'SUBMIT',
        targetType: 'seller.seller_profile',
        targetId: seller.sellerId,
        tenantId: seller.sellerId,
        purposeCode: 'SELLER_ONBOARDING',
        reasonCode: 'ONBOARDING_SUBMITTED',
        requestId: context.requestId,
        correlationId: context.correlationId,
        traceId: context.traceId,
        outcome: 'SUCCESS',
      });
      await this.outbox.record({
        eventType: 'seller.onboarding.submitted',
        schemaVersion: 1,
        occurredAt: now,
        recordedAt: now,
        aggregateType: 'seller.seller_profile',
        aggregateId: seller.sellerId,
        aggregateVersion: nextSeller.version,
        correlationId: context.correlationId,
        tenantId: seller.sellerId,
        actorRef: principal.userId,
        producer: 'seller',
        payload: { sellerId: seller.sellerId, caseId: verificationCase.caseId },
      });

      return {
        sellerId: seller.sellerId,
        lifecycleState: 'SUBMITTED',
        caseId: verificationCase.caseId,
        version: nextSeller.version,
      };
    });
  }
}

export class CreateBankChangeRequestUseCase {
  constructor(
    private readonly profiles: SellerProfileRepository,
    private readonly onboarding: SellerOnboardingRepository,
    private readonly kms: KmsEnvelopePort,
    private readonly unitOfWork: TypeOrmUnitOfWork,
    private readonly audit: AuditWriter,
  ) {}

  async execute(
    principal: RequestPrincipal,
    input: { accountHolderName: string; bankName: string; accountNumber: string; ifsc: string },
    context: ProfileAuditContext,
  ) {
    const seller = await resolveOwnSeller(this.unitOfWork, this.profiles, principal);
    if (!/^[A-Z]{4}0[A-Z0-9]{6}$/.test(input.ifsc)) {
      throw documentError('BANK.INVALID_IFSC', 400, 'The bank details are invalid.');
    }
    const now = new Date();
    const beneficiaryId = createUuidV7(now.getTime());
    const aad = `${seller.sellerId}:${beneficiaryId}`;
    const holder = await this.kms.encrypt(input.accountHolderName, aad);
    const account = await this.kms.encrypt(input.accountNumber, aad, holder.encryptedDataKey);

    return this.unitOfWork.runInTransaction(async () => {
      await this.unitOfWork.setTenantContext({
        userId: principal.userId,
        actorRef: principal.userId,
        sellerId: seller.sellerId,
      });
      const current = await this.onboarding.findActiveBeneficiary(seller.sellerId);
      if (current) {
        await this.onboarding.supersedeActiveBeneficiary(seller.sellerId);
      }
      await this.onboarding.insertBeneficiary({
        beneficiaryId,
        sellerId: seller.sellerId,
        userId: seller.userId,
        versionNumber: (current?.versionNumber ?? 0) + 1,
        accountHolderCiphertext: holder.ciphertext,
        accountHolderNonce: holder.nonce,
        accountHolderTag: holder.tag,
        bankName: input.bankName,
        accountNumberCiphertext: account.ciphertext,
        accountNumberNonce: account.nonce,
        accountNumberTag: account.tag,
        accountSuffix: accountSuffix(input.accountNumber),
        ifsc: input.ifsc,
        encryptedDataKey: account.encryptedDataKey,
        kmsKeyRef: account.kmsKeyRef,
        verificationStatus: 'UNVERIFIED',
        status: 'DRAFT',
        createdAt: now,
      });
      await this.audit.append({
        eventType: 'seller.beneficiary.captured',
        actorId: principal.userId,
        actorRole: 'SELLER',
        action: 'CREATE',
        targetType: 'seller.seller_beneficiary',
        targetId: beneficiaryId,
        tenantId: seller.sellerId,
        purposeCode: 'SELLER_ONBOARDING',
        reasonCode: 'BENEFICIARY_CAPTURED',
        requestId: context.requestId,
        correlationId: context.correlationId,
        traceId: context.traceId,
        outcome: 'SUCCESS',
      });
      return {
        beneficiaryId,
        bankName: input.bankName,
        accountSuffix: accountSuffix(input.accountNumber),
        ifsc: input.ifsc,
        verificationStatus: 'UNVERIFIED',
      };
    });
  }
}

async function buildOnboardingRecord(
  kms: KmsEnvelopePort,
  sellerId: string,
  userId: string,
  current: SellerOnboardingProfileRecord | null,
  input: OnboardingDraftInput,
  now: Date,
): Promise<SellerOnboardingProfileRecord> {
  const aad = `${sellerId}:onboarding`;
  let wrappedDataKey = current?.encryptedDataKey ?? null;
  const encryptField = async (plaintext: string) => {
    const encrypted = await kms.encrypt(plaintext, aad, wrappedDataKey);
    wrappedDataKey = encrypted.encryptedDataKey;
    return encrypted;
  };
  const legal = input.legalName ? await encryptField(input.legalName) : null;
  const gstin = input.gstin ? await encryptField(input.gstin.toUpperCase()) : null;
  const pan = input.pan ? await encryptField(input.pan.toUpperCase()) : null;
  const registered = input.registeredAddress ? await encryptField(input.registeredAddress) : null;
  const pickup = input.pickupAddress ? await encryptField(input.pickupAddress) : null;
  const dataKey = legal ?? gstin ?? pan ?? registered ?? pickup;

  return {
    sellerId,
    userId,
    legalNameCiphertext: legal?.ciphertext ?? current?.legalNameCiphertext ?? null,
    legalNameNonce: legal?.nonce ?? current?.legalNameNonce ?? null,
    legalNameTag: legal?.tag ?? current?.legalNameTag ?? null,
    tradeName: input.tradeName ?? current?.tradeName ?? null,
    entityType: input.entityType ?? current?.entityType ?? null,
    contactName: input.contactName ?? current?.contactName ?? null,
    gstinCiphertext: gstin?.ciphertext ?? current?.gstinCiphertext ?? null,
    gstinNonce: gstin?.nonce ?? current?.gstinNonce ?? null,
    gstinTag: gstin?.tag ?? current?.gstinTag ?? null,
    gstinMasked: input.gstin
      ? maskIdentifier(input.gstin.toUpperCase())
      : (current?.gstinMasked ?? null),
    gstinLookupHash: input.gstin
      ? createHash('sha256').update(input.gstin.toUpperCase()).digest('hex')
      : (current?.gstinLookupHash ?? null),
    panCiphertext: pan?.ciphertext ?? current?.panCiphertext ?? null,
    panNonce: pan?.nonce ?? current?.panNonce ?? null,
    panTag: pan?.tag ?? current?.panTag ?? null,
    panMasked: input.pan ? maskIdentifier(input.pan.toUpperCase()) : (current?.panMasked ?? null),
    panLookupHash: input.pan
      ? createHash('sha256').update(input.pan.toUpperCase()).digest('hex')
      : (current?.panLookupHash ?? null),
    fssaiNumber: input.fssaiNumber ?? current?.fssaiNumber ?? null,
    fssaiExpiresOn: input.fssaiExpiresOn ?? current?.fssaiExpiresOn ?? null,
    gstVerificationStatus: input.gstin
      ? 'UNVERIFIED'
      : (current?.gstVerificationStatus ?? 'NOT_STARTED'),
    panVerificationStatus: input.pan
      ? 'UNVERIFIED'
      : (current?.panVerificationStatus ?? 'NOT_STARTED'),
    fssaiVerificationStatus: input.fssaiNumber
      ? 'UNVERIFIED'
      : (current?.fssaiVerificationStatus ?? 'NOT_STARTED'),
    registeredAddressCiphertext:
      registered?.ciphertext ?? current?.registeredAddressCiphertext ?? null,
    registeredAddressNonce: registered?.nonce ?? current?.registeredAddressNonce ?? null,
    registeredAddressTag: registered?.tag ?? current?.registeredAddressTag ?? null,
    pickupAddressCiphertext: pickup?.ciphertext ?? current?.pickupAddressCiphertext ?? null,
    pickupAddressNonce: pickup?.nonce ?? current?.pickupAddressNonce ?? null,
    pickupAddressTag: pickup?.tag ?? current?.pickupAddressTag ?? null,
    encryptedDataKey: dataKey?.encryptedDataKey ?? current?.encryptedDataKey ?? null,
    kmsKeyRef: dataKey?.kmsKeyRef ?? current?.kmsKeyRef ?? null,
    agreementsVersion: input.agreementsVersion ?? current?.agreementsVersion ?? null,
    agreementsAcceptedAt: input.agreementsVersion ? now : (current?.agreementsAcceptedAt ?? null),
    version: (current?.version ?? 0) + 1,
    createdAt: current?.createdAt ?? now,
    updatedAt: now,
  };
}

function toOnboardingResponse(
  sellerId: string,
  lifecycleState: string,
  profile: SellerOnboardingProfileRecord | null,
  beneficiary: Awaited<ReturnType<SellerOnboardingRepository['findActiveBeneficiary']>>,
  documents: Awaited<ReturnType<DocumentObjectRepository['listBySellerId']>>,
  verificationCase: Awaited<ReturnType<VerificationCaseRepository['findLatestBySellerId']>>,
) {
  return {
    sellerId,
    lifecycleState,
    version: profile?.version ?? 1,
    tradeName: profile?.tradeName ?? null,
    entityType: profile?.entityType ?? null,
    contactName: profile?.contactName ?? null,
    gstinMasked: profile?.gstinMasked ?? null,
    panMasked: profile?.panMasked ?? null,
    fssaiNumber: profile?.fssaiNumber ?? null,
    gstVerificationStatus: profile?.gstVerificationStatus ?? 'NOT_STARTED',
    panVerificationStatus: profile?.panVerificationStatus ?? 'NOT_STARTED',
    fssaiVerificationStatus: profile?.fssaiVerificationStatus ?? 'NOT_STARTED',
    sellerVisibleMessage: verificationCase?.sellerVisibleMessage ?? null,
    beneficiary: beneficiary
      ? {
          bankName: beneficiary.bankName,
          accountSuffix: beneficiary.accountSuffix,
          ifsc: beneficiary.ifsc,
          verificationStatus: beneficiary.verificationStatus,
        }
      : null,
    documents: documents.map((document) => ({
      documentId: document.documentId,
      documentType: document.documentType,
      scanState: document.scanState,
      storageState: document.storageState,
      evidenceState: document.evidenceState,
      replacesDocumentId: document.replacesDocumentId,
      supersededByDocumentId: document.supersededByDocumentId,
    })),
  };
}

export function assertAdminReviewer(principal: RequestPrincipal, permission: string): void {
  if (principal.identityKind !== 'ADMIN' || !principal.permissions.includes(permission)) {
    throw forbidden();
  }
}
