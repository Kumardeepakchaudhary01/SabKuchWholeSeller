export type ExternalVerificationStatus =
  | 'NOT_STARTED'
  | 'UNVERIFIED'
  | 'PENDING'
  | 'VERIFIED'
  | 'FAILED';

export interface SellerOnboardingProfileRecord {
  sellerId: string;
  userId: string;
  legalNameCiphertext: string | null;
  legalNameNonce: string | null;
  legalNameTag: string | null;
  tradeName: string | null;
  entityType: string | null;
  contactName: string | null;
  gstinCiphertext: string | null;
  gstinNonce: string | null;
  gstinTag: string | null;
  gstinMasked: string | null;
  gstinLookupHash: string | null;
  panCiphertext: string | null;
  panNonce: string | null;
  panTag: string | null;
  panMasked: string | null;
  panLookupHash: string | null;
  fssaiNumber: string | null;
  fssaiExpiresOn: string | null;
  gstVerificationStatus: ExternalVerificationStatus;
  panVerificationStatus: ExternalVerificationStatus;
  fssaiVerificationStatus: ExternalVerificationStatus;
  registeredAddressCiphertext: string | null;
  registeredAddressNonce: string | null;
  registeredAddressTag: string | null;
  pickupAddressCiphertext: string | null;
  pickupAddressNonce: string | null;
  pickupAddressTag: string | null;
  encryptedDataKey: string | null;
  kmsKeyRef: string | null;
  agreementsVersion: string | null;
  agreementsAcceptedAt: Date | null;
  version: number;
  createdAt: Date;
  updatedAt: Date;
}

export interface SellerBeneficiaryRecord {
  beneficiaryId: string;
  sellerId: string;
  userId: string;
  versionNumber: number;
  accountHolderCiphertext: string;
  accountHolderNonce: string;
  accountHolderTag: string;
  bankName: string;
  accountNumberCiphertext: string;
  accountNumberNonce: string;
  accountNumberTag: string;
  accountSuffix: string;
  ifsc: string;
  encryptedDataKey: string;
  kmsKeyRef: string;
  verificationStatus: ExternalVerificationStatus;
  status: 'DRAFT' | 'SUPERSEDED';
  createdAt: Date;
}

export interface SellerOnboardingRepository {
  findProfile(sellerId: string): Promise<SellerOnboardingProfileRecord | null>;
  upsertProfile(record: SellerOnboardingProfileRecord): Promise<void>;
  findActiveBeneficiary(sellerId: string): Promise<SellerBeneficiaryRecord | null>;
  insertBeneficiary(record: SellerBeneficiaryRecord): Promise<void>;
  supersedeActiveBeneficiary(sellerId: string): Promise<void>;
  listQueue(): Promise<
    Array<{
      sellerId: string;
      displayName: string | null;
      lifecycleState: string;
      updatedAt: Date;
    }>
  >;
}

export const SELLER_ONBOARDING_REPOSITORY = Symbol('SELLER_ONBOARDING_REPOSITORY');
