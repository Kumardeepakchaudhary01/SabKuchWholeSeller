import { Injectable } from '@nestjs/common';

import type {
  ExternalVerificationStatus,
  SellerBeneficiaryRecord,
  SellerOnboardingProfileRecord,
  SellerOnboardingRepository,
} from '../../../modules/seller/domain/onboarding.types';
import { returningRows } from '../sql-result';
import { TypeOrmUnitOfWork } from '../typeorm-unit-of-work';

@Injectable()
export class TypeOrmSellerOnboardingRepository implements SellerOnboardingRepository {
  constructor(private readonly unitOfWork: TypeOrmUnitOfWork) {}

  async findProfile(sellerId: string): Promise<SellerOnboardingProfileRecord | null> {
    const rows = (await this.query(
      `SELECT * FROM seller.seller_onboarding_profile WHERE seller_id = $1 LIMIT 1`,
      [sellerId],
    )) as OnboardingRow[];
    return rows[0] ? mapOnboarding(rows[0]) : null;
  }

  async upsertProfile(record: SellerOnboardingProfileRecord): Promise<void> {
    const rows = returningRows(
      await this.query(
        `INSERT INTO seller.seller_onboarding_profile (
         seller_id, user_id, legal_name_ciphertext, legal_name_nonce, legal_name_tag,
         trade_name, entity_type, contact_name, gstin_ciphertext, gstin_nonce, gstin_tag,
         gstin_masked, gstin_lookup_hash, pan_ciphertext, pan_nonce, pan_tag, pan_masked,
         pan_lookup_hash, fssai_number, fssai_expires_on, gst_verification_status,
         pan_verification_status, fssai_verification_status, registered_address_ciphertext,
         registered_address_nonce, registered_address_tag, pickup_address_ciphertext,
         pickup_address_nonce, pickup_address_tag, encrypted_data_key, kms_key_ref,
         agreements_version, agreements_accepted_at, version, created_at, updated_at
       ) VALUES (
         $1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20,$21,$22,$23,
         $24,$25,$26,$27,$28,$29,$30,$31,$32,$33,$34,$35,$36
       )
       ON CONFLICT (seller_id) DO UPDATE SET
         legal_name_ciphertext = EXCLUDED.legal_name_ciphertext,
         legal_name_nonce = EXCLUDED.legal_name_nonce,
         legal_name_tag = EXCLUDED.legal_name_tag,
         trade_name = EXCLUDED.trade_name,
         entity_type = EXCLUDED.entity_type,
         contact_name = EXCLUDED.contact_name,
         gstin_ciphertext = EXCLUDED.gstin_ciphertext,
         gstin_nonce = EXCLUDED.gstin_nonce,
         gstin_tag = EXCLUDED.gstin_tag,
         gstin_masked = EXCLUDED.gstin_masked,
         gstin_lookup_hash = EXCLUDED.gstin_lookup_hash,
         pan_ciphertext = EXCLUDED.pan_ciphertext,
         pan_nonce = EXCLUDED.pan_nonce,
         pan_tag = EXCLUDED.pan_tag,
         pan_masked = EXCLUDED.pan_masked,
         pan_lookup_hash = EXCLUDED.pan_lookup_hash,
         fssai_number = EXCLUDED.fssai_number,
         fssai_expires_on = EXCLUDED.fssai_expires_on,
         gst_verification_status = EXCLUDED.gst_verification_status,
         pan_verification_status = EXCLUDED.pan_verification_status,
         fssai_verification_status = EXCLUDED.fssai_verification_status,
         registered_address_ciphertext = EXCLUDED.registered_address_ciphertext,
         registered_address_nonce = EXCLUDED.registered_address_nonce,
         registered_address_tag = EXCLUDED.registered_address_tag,
         pickup_address_ciphertext = EXCLUDED.pickup_address_ciphertext,
         pickup_address_nonce = EXCLUDED.pickup_address_nonce,
         pickup_address_tag = EXCLUDED.pickup_address_tag,
         encrypted_data_key = EXCLUDED.encrypted_data_key,
         kms_key_ref = EXCLUDED.kms_key_ref,
         agreements_version = EXCLUDED.agreements_version,
         agreements_accepted_at = EXCLUDED.agreements_accepted_at,
         version = EXCLUDED.version,
         updated_at = EXCLUDED.updated_at
       WHERE seller.seller_onboarding_profile.version = $37
       RETURNING seller_id`,
        [
          record.sellerId,
          record.userId,
          record.legalNameCiphertext,
          record.legalNameNonce,
          record.legalNameTag,
          record.tradeName,
          record.entityType,
          record.contactName,
          record.gstinCiphertext,
          record.gstinNonce,
          record.gstinTag,
          record.gstinMasked,
          record.gstinLookupHash,
          record.panCiphertext,
          record.panNonce,
          record.panTag,
          record.panMasked,
          record.panLookupHash,
          record.fssaiNumber,
          record.fssaiExpiresOn,
          record.gstVerificationStatus,
          record.panVerificationStatus,
          record.fssaiVerificationStatus,
          record.registeredAddressCiphertext,
          record.registeredAddressNonce,
          record.registeredAddressTag,
          record.pickupAddressCiphertext,
          record.pickupAddressNonce,
          record.pickupAddressTag,
          record.encryptedDataKey,
          record.kmsKeyRef,
          record.agreementsVersion,
          record.agreementsAcceptedAt,
          record.version,
          record.createdAt,
          record.updatedAt,
          record.version - 1,
        ],
      ),
    ) as Array<{ seller_id: string }>;
    if (rows.length !== 1) {
      throw new Error('ONBOARDING_PROFILE_VERSION_CONFLICT');
    }
  }

  async findActiveBeneficiary(sellerId: string): Promise<SellerBeneficiaryRecord | null> {
    const rows = (await this.query(
      `SELECT * FROM seller.seller_beneficiary WHERE seller_id = $1 AND status = 'DRAFT' LIMIT 1`,
      [sellerId],
    )) as BeneficiaryRow[];
    return rows[0] ? mapBeneficiary(rows[0]) : null;
  }

  async insertBeneficiary(record: SellerBeneficiaryRecord): Promise<void> {
    await this.query(
      `INSERT INTO seller.seller_beneficiary (
         beneficiary_id, seller_id, user_id, version_number, account_holder_ciphertext,
         account_holder_nonce, account_holder_tag, bank_name, account_number_ciphertext,
         account_number_nonce, account_number_tag, account_suffix, ifsc, encrypted_data_key,
         kms_key_ref, verification_status, status, created_at
       ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18)`,
      [
        record.beneficiaryId,
        record.sellerId,
        record.userId,
        record.versionNumber,
        record.accountHolderCiphertext,
        record.accountHolderNonce,
        record.accountHolderTag,
        record.bankName,
        record.accountNumberCiphertext,
        record.accountNumberNonce,
        record.accountNumberTag,
        record.accountSuffix,
        record.ifsc,
        record.encryptedDataKey,
        record.kmsKeyRef,
        record.verificationStatus,
        record.status,
        record.createdAt,
      ],
    );
  }

  async supersedeActiveBeneficiary(sellerId: string): Promise<void> {
    await this.query(
      `UPDATE seller.seller_beneficiary SET status = 'SUPERSEDED' WHERE seller_id = $1 AND status = 'DRAFT'`,
      [sellerId],
    );
  }

  async listQueue(): Promise<
    Array<{ sellerId: string; displayName: string | null; lifecycleState: string; updatedAt: Date }>
  > {
    const rows = (await this.query(
      `SELECT seller_id, display_name, lifecycle_state, updated_at
       FROM seller.seller_profile
       WHERE lifecycle_state IN ('SUBMITTED', 'UNDER_REVIEW', 'CORRECTION_REQUESTED')
       ORDER BY updated_at DESC`,
    )) as Array<{
      seller_id: string;
      display_name: string | null;
      lifecycle_state: string;
      updated_at: Date;
    }>;
    return rows.map((row) => ({
      sellerId: row.seller_id,
      displayName: row.display_name,
      lifecycleState: row.lifecycle_state,
      updatedAt: row.updated_at,
    }));
  }

  private async query(sql: string, params: unknown[] = []): Promise<unknown> {
    const runner = this.unitOfWork.getQueryRunner();
    if (!runner) {
      throw new Error('Onboarding queries require an active tenant transaction.');
    }
    return runner.query(sql, params);
  }
}

interface OnboardingRow {
  seller_id: string;
  user_id: string;
  legal_name_ciphertext: string | null;
  legal_name_nonce: string | null;
  legal_name_tag: string | null;
  trade_name: string | null;
  entity_type: string | null;
  contact_name: string | null;
  gstin_ciphertext: string | null;
  gstin_nonce: string | null;
  gstin_tag: string | null;
  gstin_masked: string | null;
  gstin_lookup_hash: string | null;
  pan_ciphertext: string | null;
  pan_nonce: string | null;
  pan_tag: string | null;
  pan_masked: string | null;
  pan_lookup_hash: string | null;
  fssai_number: string | null;
  fssai_expires_on: string | null;
  gst_verification_status: ExternalVerificationStatus;
  pan_verification_status: ExternalVerificationStatus;
  fssai_verification_status: ExternalVerificationStatus;
  registered_address_ciphertext: string | null;
  registered_address_nonce: string | null;
  registered_address_tag: string | null;
  pickup_address_ciphertext: string | null;
  pickup_address_nonce: string | null;
  pickup_address_tag: string | null;
  encrypted_data_key: string | null;
  kms_key_ref: string | null;
  agreements_version: string | null;
  agreements_accepted_at: Date | null;
  version: number;
  created_at: Date;
  updated_at: Date;
}

interface BeneficiaryRow {
  beneficiary_id: string;
  seller_id: string;
  user_id: string;
  version_number: number;
  account_holder_ciphertext: string;
  account_holder_nonce: string;
  account_holder_tag: string;
  bank_name: string;
  account_number_ciphertext: string;
  account_number_nonce: string;
  account_number_tag: string;
  account_suffix: string;
  ifsc: string;
  encrypted_data_key: string;
  kms_key_ref: string;
  verification_status: ExternalVerificationStatus;
  status: 'DRAFT' | 'SUPERSEDED';
  created_at: Date;
}

function mapOnboarding(row: OnboardingRow): SellerOnboardingProfileRecord {
  return {
    sellerId: row.seller_id,
    userId: row.user_id,
    legalNameCiphertext: row.legal_name_ciphertext,
    legalNameNonce: row.legal_name_nonce,
    legalNameTag: row.legal_name_tag,
    tradeName: row.trade_name,
    entityType: row.entity_type,
    contactName: row.contact_name,
    gstinCiphertext: row.gstin_ciphertext,
    gstinNonce: row.gstin_nonce,
    gstinTag: row.gstin_tag,
    gstinMasked: row.gstin_masked,
    gstinLookupHash: row.gstin_lookup_hash,
    panCiphertext: row.pan_ciphertext,
    panNonce: row.pan_nonce,
    panTag: row.pan_tag,
    panMasked: row.pan_masked,
    panLookupHash: row.pan_lookup_hash,
    fssaiNumber: row.fssai_number,
    fssaiExpiresOn: row.fssai_expires_on,
    gstVerificationStatus: row.gst_verification_status,
    panVerificationStatus: row.pan_verification_status,
    fssaiVerificationStatus: row.fssai_verification_status,
    registeredAddressCiphertext: row.registered_address_ciphertext,
    registeredAddressNonce: row.registered_address_nonce,
    registeredAddressTag: row.registered_address_tag,
    pickupAddressCiphertext: row.pickup_address_ciphertext,
    pickupAddressNonce: row.pickup_address_nonce,
    pickupAddressTag: row.pickup_address_tag,
    encryptedDataKey: row.encrypted_data_key,
    kmsKeyRef: row.kms_key_ref,
    agreementsVersion: row.agreements_version,
    agreementsAcceptedAt: row.agreements_accepted_at,
    version: Number(row.version),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function mapBeneficiary(row: BeneficiaryRow): SellerBeneficiaryRecord {
  return {
    beneficiaryId: row.beneficiary_id,
    sellerId: row.seller_id,
    userId: row.user_id,
    versionNumber: Number(row.version_number),
    accountHolderCiphertext: row.account_holder_ciphertext,
    accountHolderNonce: row.account_holder_nonce,
    accountHolderTag: row.account_holder_tag,
    bankName: row.bank_name,
    accountNumberCiphertext: row.account_number_ciphertext,
    accountNumberNonce: row.account_number_nonce,
    accountNumberTag: row.account_number_tag,
    accountSuffix: row.account_suffix,
    ifsc: row.ifsc,
    encryptedDataKey: row.encrypted_data_key,
    kmsKeyRef: row.kms_key_ref,
    verificationStatus: row.verification_status,
    status: row.status,
    createdAt: row.created_at,
  };
}

export function assertUpsertWrote(result: unknown): void {
  void returningRows(result);
}
