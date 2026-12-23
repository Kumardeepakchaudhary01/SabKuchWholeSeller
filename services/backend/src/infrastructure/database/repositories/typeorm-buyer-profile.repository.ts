import { Injectable } from '@nestjs/common';

import type {
  BuyerProfileRecord,
  BuyerProfileRepository,
  BuyerProfileStatus,
} from '../../../modules/buyer/domain/buyer.types';
import { TypeOrmUnitOfWork } from '../typeorm-unit-of-work';

interface BuyerProfileRow {
  buyer_id: string;
  user_id: string;
  display_name: string | null;
  profile_status: BuyerProfileStatus;
  business_profile_complete: boolean;
  version: number;
  created_at: Date;
  updated_at: Date;
}

@Injectable()
export class TypeOrmBuyerProfileRepository implements BuyerProfileRepository {
  constructor(private readonly unitOfWork: TypeOrmUnitOfWork) {}

  async findByUserId(userId: string): Promise<BuyerProfileRecord | null> {
    const rows = (await this.query(`SELECT * FROM buyer.buyer_profile WHERE user_id = $1 LIMIT 1`, [
      userId,
    ])) as BuyerProfileRow[];
    return rows[0] ? mapBuyer(rows[0]) : null;
  }

  async insert(profile: BuyerProfileRecord): Promise<void> {
    await this.query(
      `INSERT INTO buyer.buyer_profile (
         buyer_id, user_id, display_name, profile_status, business_profile_complete,
         version, created_at, updated_at
       ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8)`,
      [
        profile.buyerId,
        profile.userId,
        profile.displayName,
        profile.profileStatus,
        profile.businessProfileComplete,
        profile.version,
        profile.createdAt,
        profile.updatedAt,
      ],
    );
  }

  async update(profile: BuyerProfileRecord): Promise<void> {
    const rows = returningRows(
      await this.query(
        `UPDATE buyer.buyer_profile
         SET display_name = $2,
             profile_status = $3,
             business_profile_complete = $4,
             version = $5,
             updated_at = $6
         WHERE buyer_id = $1 AND version = $7
         RETURNING buyer_id`,
        [
          profile.buyerId,
          profile.displayName,
          profile.profileStatus,
          profile.businessProfileComplete,
          profile.version,
          profile.updatedAt,
          profile.version - 1,
        ],
      ),
    ) as Array<{ buyer_id: string }>;
    if (rows.length !== 1) {
      throw new Error('BUYER_PROFILE_VERSION_CONFLICT');
    }
  }

  private async query(sql: string, params: unknown[] = []): Promise<unknown> {
    const runner = this.unitOfWork.getQueryRunner();
    if (!runner) {
      throw new Error('Buyer profile queries require an active tenant transaction.');
    }
    return runner.query(sql, params);
  }
}

function returningRows(result: unknown): unknown[] {
  if (Array.isArray(result) && Array.isArray(result[0])) {
    return result[0] as unknown[];
  }
  return Array.isArray(result) ? result : [];
}

function mapBuyer(row: BuyerProfileRow): BuyerProfileRecord {
  return {
    buyerId: row.buyer_id,
    userId: row.user_id,
    displayName: row.display_name,
    profileStatus: row.profile_status,
    businessProfileComplete: row.business_profile_complete,
    version: Number(row.version),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}
