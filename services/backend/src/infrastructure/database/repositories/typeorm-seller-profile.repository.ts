import { Injectable } from '@nestjs/common';

import type {
  SellerLifecycleState,
  SellerProfileRecord,
  SellerProfileRepository,
} from '../../../modules/seller/domain/seller.types';
import { TypeOrmUnitOfWork } from '../typeorm-unit-of-work';

interface SellerProfileRow {
  seller_id: string;
  user_id: string;
  display_name: string | null;
  entity_type: string | null;
  lifecycle_state: SellerLifecycleState;
  version: number;
  created_at: Date;
  updated_at: Date;
}

@Injectable()
export class TypeOrmSellerProfileRepository implements SellerProfileRepository {
  constructor(private readonly unitOfWork: TypeOrmUnitOfWork) {}

  async findByUserId(userId: string): Promise<SellerProfileRecord | null> {
    const rows = (await this.query(
      `SELECT * FROM seller.seller_profile WHERE user_id = $1 LIMIT 1`,
      [userId],
    )) as SellerProfileRow[];
    return rows[0] ? mapSeller(rows[0]) : null;
  }

  async findBySellerId(sellerId: string): Promise<SellerProfileRecord | null> {
    const rows = (await this.query(
      `SELECT * FROM seller.seller_profile WHERE seller_id = $1 LIMIT 1`,
      [sellerId],
    )) as SellerProfileRow[];
    return rows[0] ? mapSeller(rows[0]) : null;
  }

  async insert(profile: SellerProfileRecord): Promise<void> {
    const inserted = await this.insertIfAbsent(profile);
    if (!inserted) {
      throw new Error('SELLER_PROFILE_ALREADY_EXISTS');
    }
  }

  async insertIfAbsent(profile: SellerProfileRecord): Promise<boolean> {
    const rows = returningRows(
      await this.query(
        `INSERT INTO seller.seller_profile (
           seller_id, user_id, display_name, entity_type, lifecycle_state,
           version, created_at, updated_at
         ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8)
         ON CONFLICT (user_id) DO NOTHING
         RETURNING seller_id`,
        [
          profile.sellerId,
          profile.userId,
          profile.displayName,
          profile.entityType,
          profile.lifecycleState,
          profile.version,
          profile.createdAt,
          profile.updatedAt,
        ],
      ),
    ) as Array<{ seller_id: string }>;
    return rows.length === 1;
  }

  async update(profile: SellerProfileRecord): Promise<void> {
    const rows = returningRows(
      await this.query(
        `UPDATE seller.seller_profile
         SET display_name = $2,
             entity_type = $3,
             version = $4,
             updated_at = $5
         WHERE seller_id = $1 AND version = $6
         RETURNING seller_id`,
        [
          profile.sellerId,
          profile.displayName,
          profile.entityType,
          profile.version,
          profile.updatedAt,
          profile.version - 1,
        ],
      ),
    ) as Array<{ seller_id: string }>;
    if (rows.length !== 1) {
      throw new Error('SELLER_PROFILE_VERSION_CONFLICT');
    }
  }

  async updateLifecycle(profile: SellerProfileRecord): Promise<void> {
    const rows = (await this.query(
      `SELECT seller.transition_lifecycle($1, $2, $3, $4) AS updated`,
      [profile.sellerId, profile.version - 1, profile.lifecycleState, profile.updatedAt],
    )) as Array<{ updated: number }>;
    if (Number(rows[0]?.updated ?? 0) !== 1) {
      throw new Error('SELLER_PROFILE_VERSION_CONFLICT');
    }
  }

  async appendStatusHistory(input: {
    sellerStatusHistoryId: string;
    sellerId: string;
    priorState: string | null;
    newState: string;
    actorUserId: string;
    reasonCode: string;
    occurredAt: Date;
  }): Promise<void> {
    await this.query(
      `INSERT INTO seller.seller_status_history (
         seller_status_history_id, seller_id, prior_state, new_state,
         actor_user_id, reason_code, occurred_at
       ) VALUES ($1,$2,$3,$4,$5,$6,$7)`,
      [
        input.sellerStatusHistoryId,
        input.sellerId,
        input.priorState,
        input.newState,
        input.actorUserId,
        input.reasonCode,
        input.occurredAt,
      ],
    );
  }

  private async query(sql: string, params: unknown[] = []): Promise<unknown> {
    const runner = this.unitOfWork.getQueryRunner();
    if (!runner) {
      throw new Error('Seller profile queries require an active tenant transaction.');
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

function mapSeller(row: SellerProfileRow): SellerProfileRecord {
  return {
    sellerId: row.seller_id,
    userId: row.user_id,
    displayName: row.display_name,
    entityType: row.entity_type,
    lifecycleState: row.lifecycle_state,
    version: Number(row.version),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}
