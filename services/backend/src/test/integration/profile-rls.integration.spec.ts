import { createUuidV7 } from '@sabkuch/domain-kernel';
import { Client, Pool, type PoolClient } from 'pg';
import { DataSource } from 'typeorm';

import { createTypeOrmOptions } from '../../infrastructure/database/typeorm-options';
import { loadLocalEnv } from '../load-local-env';

describe('M6 PostgreSQL RLS isolation', () => {
  const buyerAUser = createUuidV7();
  const buyerBUser = createUuidV7();
  const sellerAUser = createUuidV7();
  const sellerBUser = createUuidV7();
  const buyerAId = createUuidV7();
  const buyerBId = createUuidV7();
  const sellerAId = createUuidV7();
  const sellerBId = createUuidV7();

  beforeAll(async () => {
    loadLocalEnv();
    const dataSource = new DataSource(createTypeOrmOptions(process.env.DATABASE_MIGRATION_URL!));
    await dataSource.initialize();
    await dataSource.runMigrations({ transaction: 'all' });
    await dataSource.destroy();

    const migrator = new Client({ connectionString: process.env.DATABASE_MIGRATION_URL });
    await migrator.connect();
    try {
      for (const [userId, sub] of [
        [buyerAUser, `buyer-a-${buyerAUser}`],
        [buyerBUser, `buyer-b-${buyerBUser}`],
        [sellerAUser, `seller-a-${sellerAUser}`],
        [sellerBUser, `seller-b-${sellerBUser}`],
      ] as const) {
        await migrator.query(
          `INSERT INTO identity.user_profile (user_id, cognito_sub, identity_kind, status)
           VALUES ($1, $2, 'MOBILE', 'ACTIVE')
           ON CONFLICT (user_id) DO NOTHING`,
          [userId, sub],
        );
      }
    } finally {
      await migrator.end();
    }

    await withApi(async (client) => {
      await insertBuyer(client, buyerAUser, buyerAId, 'Buyer A');
      await insertBuyer(client, buyerBUser, buyerBId, 'Buyer B');
      await insertSeller(client, sellerAUser, sellerAId, 'Seller A');
      await insertSeller(client, sellerBUser, sellerBId, 'Seller B');
    });
  });

  it('verifies runtime roles, FORCE RLS and table ownership', async () => {
    const api = new Client({ connectionString: process.env.DATABASE_URL });
    await api.connect();
    try {
      const current = await api.query<{ current_user: string }>(`SELECT current_user`);
      expect(current.rows[0]?.current_user).toBe('sabkuch_api');
      const role = await api.query<{ rolsuper: boolean; rolbypassrls: boolean }>(
        `SELECT rolsuper, rolbypassrls FROM pg_roles WHERE rolname = current_user`,
      );
      expect(role.rows[0]?.rolsuper).toBe(false);
      expect(role.rows[0]?.rolbypassrls).toBe(false);
    } finally {
      await api.end();
    }

    const migrator = new Client({ connectionString: process.env.DATABASE_MIGRATION_URL });
    await migrator.connect();
    try {
      const flags = await migrator.query<{
        table_name: string;
        relrowsecurity: boolean;
        relforcerowsecurity: boolean;
        owner: string;
      }>(
        `SELECT n.nspname || '.' || c.relname AS table_name,
                c.relrowsecurity,
                c.relforcerowsecurity,
                pg_get_userbyid(c.relowner) AS owner
         FROM pg_class c
         JOIN pg_namespace n ON n.oid = c.relnamespace
         WHERE (n.nspname, c.relname) IN (
           ('buyer', 'buyer_profile'),
           ('seller', 'seller_profile'),
           ('seller', 'seller_status_history')
         )`,
      );
      expect(flags.rows).toHaveLength(3);
      for (const row of flags.rows) {
        expect(row.relrowsecurity).toBe(true);
        expect(row.relforcerowsecurity).toBe(true);
        expect(row.owner).toBe('sabkuch_migrator');
      }

      await migrator.query('BEGIN');
      const ownerRead = await migrator.query(`SELECT buyer_id FROM buyer.buyer_profile`);
      expect(ownerRead.rows).toHaveLength(0);
      await migrator.query('ROLLBACK');
    } finally {
      await migrator.end();
    }
  });

  it('denies missing or invalid tenant context and isolates Buyer rows', async () => {
    await withApi(async (client) => {
      await client.query('BEGIN');
      const missing = await client.query(`SELECT buyer_id FROM buyer.buyer_profile`);
      expect(missing.rows).toHaveLength(0);
      await expect(
        client.query(
          `INSERT INTO buyer.buyer_profile (buyer_id, user_id, profile_status)
           VALUES ($1, $2, 'INCOMPLETE')`,
          [createUuidV7(), buyerAUser],
        ),
      ).rejects.toThrow();
      await client.query('ROLLBACK');

      await client.query('BEGIN');
      await client.query(`SELECT set_config('app.user_id', $1, true)`, ['not-a-uuid']);
      await expect(client.query(`SELECT buyer_id FROM buyer.buyer_profile`)).rejects.toThrow();
      await client.query('ROLLBACK');

      await client.query('BEGIN');
      await setBuyerContext(client, buyerAUser, buyerAId);
      const own = await client.query<{ buyer_id: string }>(
        `SELECT buyer_id FROM buyer.buyer_profile`,
      );
      expect(own.rows.map((row) => row.buyer_id)).toEqual([buyerAId]);
      const cross = await client.query(
        `SELECT buyer_id FROM buyer.buyer_profile WHERE buyer_id = $1`,
        [buyerBId],
      );
      expect(cross.rows).toHaveLength(0);
      const updated = await client.query(
        `UPDATE buyer.buyer_profile SET display_name = 'Hacked' WHERE buyer_id = $1`,
        [buyerBId],
      );
      expect(updated.rowCount).toBe(0);
      await client.query('COMMIT');

      await expectDenied(
        client,
        buyerAUser,
        buyerAId,
        `DELETE FROM buyer.buyer_profile WHERE buyer_id = $1`,
        [buyerBId],
      );
      await expectDenied(
        client,
        buyerAUser,
        buyerAId,
        `INSERT INTO buyer.buyer_profile (buyer_id, user_id, profile_status)
         VALUES ($1, $2, 'INCOMPLETE')`,
        [createUuidV7(), buyerBUser],
      );
      await expectDenied(
        client,
        buyerAUser,
        buyerAId,
        `UPDATE buyer.buyer_profile SET user_id = $1 WHERE buyer_id = $2`,
        [buyerBUser, buyerAId],
      );
    });
  });

  it('isolates Seller rows and status history', async () => {
    await withApi(async (client) => {
      await client.query('BEGIN');
      const missing = await client.query(`SELECT seller_id FROM seller.seller_profile`);
      expect(missing.rows).toHaveLength(0);
      await client.query('ROLLBACK');

      await client.query('BEGIN');
      await setSellerContext(client, sellerAUser, sellerAId);
      const own = await client.query<{ seller_id: string }>(
        `SELECT seller_id FROM seller.seller_profile`,
      );
      expect(own.rows.map((row) => row.seller_id)).toEqual([sellerAId]);
      const cross = await client.query(
        `SELECT seller_id FROM seller.seller_profile WHERE seller_id = $1`,
        [sellerBId],
      );
      expect(cross.rows).toHaveLength(0);
      const updated = await client.query(
        `UPDATE seller.seller_profile SET display_name = 'Hacked' WHERE seller_id = $1`,
        [sellerBId],
      );
      expect(updated.rowCount).toBe(0);
      const history = await client.query(`SELECT seller_id FROM seller.seller_status_history`);
      expect(history.rows.every((row: { seller_id: string }) => row.seller_id === sellerAId)).toBe(
        true,
      );
      await client.query('COMMIT');

      await expectDenied(
        client,
        sellerAUser,
        sellerAId,
        `DELETE FROM seller.seller_profile WHERE seller_id = $1`,
        [sellerBId],
        'seller',
      );
      await expectDenied(
        client,
        sellerAUser,
        sellerAId,
        `INSERT INTO seller.seller_profile (seller_id, user_id, lifecycle_state)
         VALUES ($1, $2, 'DRAFT')`,
        [createUuidV7(), sellerBUser],
        'seller',
      );
      await expectDenied(
        client,
        sellerAUser,
        sellerAId,
        `UPDATE seller.seller_profile SET seller_id = $1 WHERE seller_id = $2`,
        [sellerBId, sellerAId],
        'seller',
      );
    });
  });

  it('denies cross-role table access under the other tenant context', async () => {
    await withApi(async (client) => {
      await client.query('BEGIN');
      await setBuyerContext(client, buyerAUser, buyerAId);
      const sellerRows = await client.query(`SELECT seller_id FROM seller.seller_profile`);
      expect(sellerRows.rows).toHaveLength(0);
      await client.query('COMMIT');

      await client.query('BEGIN');
      await setSellerContext(client, sellerAUser, sellerAId);
      const buyerRows = await client.query(`SELECT buyer_id FROM buyer.buyer_profile`);
      expect(buyerRows.rows).toHaveLength(0);
      await client.query('COMMIT');
    });
  });

  it('clears transaction-local context after commit, rollback and pooled reuse', async () => {
    const pool = new Pool({ connectionString: process.env.DATABASE_URL, max: 1 });
    try {
      const first = await pool.connect();
      try {
        await first.query('BEGIN');
        await setBuyerContext(first, buyerAUser, buyerAId);
        const visible = await first.query(`SELECT buyer_id FROM buyer.buyer_profile`);
        expect(visible.rows).toHaveLength(1);
        await first.query('COMMIT');
        const leaked = await first.query(`SELECT current_setting('app.user_id', true) AS user_id`);
        expect(leaked.rows[0]?.user_id ?? '').toBe('');
      } finally {
        first.release();
      }

      const reused = await pool.connect();
      try {
        await reused.query('BEGIN');
        const missing = await reused.query(`SELECT buyer_id FROM buyer.buyer_profile`);
        expect(missing.rows).toHaveLength(0);
        await setBuyerContext(reused, buyerBUser, buyerBId);
        const own = await reused.query<{ buyer_id: string }>(
          `SELECT buyer_id FROM buyer.buyer_profile`,
        );
        expect(own.rows.map((row) => row.buyer_id)).toEqual([buyerBId]);
        await reused.query('ROLLBACK');
        const afterRollback = await reused.query(
          `SELECT current_setting('app.buyer_id', true) AS buyer_id`,
        );
        expect(afterRollback.rows[0]?.buyer_id ?? '').toBe('');
      } finally {
        reused.release();
      }
    } finally {
      await pool.end();
    }
  });

  it('keeps concurrent tenant transactions isolated', async () => {
    const pool = new Pool({ connectionString: process.env.DATABASE_URL, max: 2 });
    try {
      const [left, right] = await Promise.all([pool.connect(), pool.connect()]);
      try {
        await Promise.all([left.query('BEGIN'), right.query('BEGIN')]);
        await Promise.all([
          setBuyerContext(left, buyerAUser, buyerAId),
          setBuyerContext(right, buyerBUser, buyerBId),
        ]);
        const [leftRows, rightRows] = await Promise.all([
          left.query<{ buyer_id: string }>(`SELECT buyer_id FROM buyer.buyer_profile`),
          right.query<{ buyer_id: string }>(`SELECT buyer_id FROM buyer.buyer_profile`),
        ]);
        expect(leftRows.rows.map((row) => row.buyer_id)).toEqual([buyerAId]);
        expect(rightRows.rows.map((row) => row.buyer_id)).toEqual([buyerBId]);
        await Promise.all([left.query('COMMIT'), right.query('COMMIT')]);
      } finally {
        left.release();
        right.release();
      }
    } finally {
      await pool.end();
    }
  });

  it('denies worker access to profile tables', async () => {
    const worker = new Client({ connectionString: workerUrl() });
    await worker.connect();
    try {
      await expect(worker.query(`SELECT seller_id FROM seller.seller_profile`)).rejects.toThrow(
        /permission denied/i,
      );
      await expect(worker.query(`SELECT buyer_id FROM buyer.buyer_profile`)).rejects.toThrow(
        /permission denied/i,
      );
      await expect(
        worker.query(`SELECT seller_status_history_id FROM seller.seller_status_history`),
      ).rejects.toThrow(/permission denied/i);
    } finally {
      await worker.end();
    }
  });

  it('rejects invalid Buyer status and runtime history or audit mutation', async () => {
    await withApi(async (client) => {
      await client.query('BEGIN');
      await setBuyerContext(client, buyerAUser, buyerAId);
      await expect(
        client.query(
          `UPDATE buyer.buyer_profile SET profile_status = 'DELETED' WHERE buyer_id = $1`,
          [buyerAId],
        ),
      ).rejects.toThrow();
      await client.query('ROLLBACK');

      await client.query('BEGIN');
      await setBuyerContext(client, buyerAUser, buyerAId);
      await expect(
        client.query(
          `UPDATE buyer.buyer_profile SET profile_status = 'ACTIVE' WHERE buyer_id = $1`,
          [buyerAId],
        ),
      ).rejects.toThrow(/permission denied/i);
      await client.query('ROLLBACK');

      await client.query('BEGIN');
      await setSellerContext(client, sellerAUser, sellerAId);
      await expect(
        client.query(
          `UPDATE seller.seller_profile SET lifecycle_state = 'APPROVED' WHERE seller_id = $1`,
          [sellerAId],
        ),
      ).rejects.toThrow(/permission denied/i);
      await client.query('ROLLBACK');

      await client.query('BEGIN');
      await setSellerContext(client, sellerAUser, sellerAId);
      await expect(
        client.query(
          `INSERT INTO seller.seller_status_history (
             seller_status_history_id, seller_id, prior_state, new_state, actor_user_id, reason_code
           ) VALUES ($1, $2, 'DRAFT', 'NOT_A_STATE', $3, 'TEST')`,
          [createUuidV7(), sellerAId, sellerAUser],
        ),
      ).rejects.toThrow();
      await client.query('ROLLBACK');

      await client.query('BEGIN');
      await setSellerContext(client, sellerAUser, sellerAId);
      await expect(
        client.query(
          `UPDATE seller.seller_status_history SET reason_code = 'TAMPER' WHERE seller_id = $1`,
          [sellerAId],
        ),
      ).rejects.toThrow();
      await client.query('ROLLBACK');

      await client.query('BEGIN');
      await setSellerContext(client, sellerAUser, sellerAId);
      await expect(
        client.query(`DELETE FROM seller.seller_status_history WHERE seller_id = $1`, [sellerAId]),
      ).rejects.toThrow();
      await client.query('ROLLBACK');

      await expect(client.query(`UPDATE audit.audit_event SET outcome = 'TAMPER'`)).rejects.toThrow(
        /append-only|permission denied/i,
      );
      await expect(client.query(`DELETE FROM audit.audit_event`)).rejects.toThrow(
        /append-only|permission denied/i,
      );
    });
  });
});

async function withApi(work: (client: Client) => Promise<void>): Promise<void> {
  const client = new Client({ connectionString: process.env.DATABASE_URL });
  await client.connect();
  try {
    await work(client);
  } finally {
    await client.end();
  }
}

async function insertBuyer(
  client: Client,
  userId: string,
  buyerId: string,
  displayName: string,
): Promise<void> {
  await client.query('BEGIN');
  await setBuyerContext(client, userId, buyerId);
  await client.query(
    `INSERT INTO buyer.buyer_profile (buyer_id, user_id, display_name, profile_status)
     VALUES ($1, $2, $3, 'ACTIVE')
     ON CONFLICT (user_id) DO NOTHING`,
    [buyerId, userId, displayName],
  );
  await client.query('COMMIT');
}

async function insertSeller(
  client: Client,
  userId: string,
  sellerId: string,
  displayName: string,
): Promise<void> {
  await client.query('BEGIN');
  await setSellerContext(client, userId, sellerId);
  await client.query(
    `INSERT INTO seller.seller_profile (seller_id, user_id, display_name, lifecycle_state)
     VALUES ($1, $2, $3, 'APPROVED')
     ON CONFLICT (user_id) DO NOTHING`,
    [sellerId, userId, displayName],
  );
  await client.query(
    `INSERT INTO seller.seller_status_history (
       seller_status_history_id, seller_id, prior_state, new_state, actor_user_id, reason_code
     ) VALUES ($1, $2, NULL, 'APPROVED', $3, 'TEST_FIXTURE')`,
    [createUuidV7(), sellerId, userId],
  );
  await client.query('COMMIT');
}

async function expectDenied(
  client: Client,
  userId: string,
  tenantId: string,
  sql: string,
  params: unknown[],
  kind: 'buyer' | 'seller' = 'buyer',
): Promise<void> {
  await client.query('BEGIN');
  if (kind === 'buyer') {
    await setBuyerContext(client, userId, tenantId);
  } else {
    await setSellerContext(client, userId, tenantId);
  }
  await expect(client.query(sql, params)).rejects.toThrow();
  await client.query('ROLLBACK');
}

async function setBuyerContext(
  client: Client | PoolClient,
  userId: string,
  buyerId: string,
): Promise<void> {
  await client.query(`SELECT set_config('app.user_id', $1, true)`, [userId]);
  await client.query(`SELECT set_config('app.buyer_id', $1, true)`, [buyerId]);
  await client.query(`SELECT set_config('app.seller_id', '', true)`);
}

async function setSellerContext(
  client: Client | PoolClient,
  userId: string,
  sellerId: string,
): Promise<void> {
  await client.query(`SELECT set_config('app.user_id', $1, true)`, [userId]);
  await client.query(`SELECT set_config('app.seller_id', $1, true)`, [sellerId]);
  await client.query(`SELECT set_config('app.buyer_id', '', true)`);
}

function workerUrl(): string {
  return `postgresql://${process.env.DATABASE_WORKER_USER}:${process.env.DATABASE_WORKER_PASSWORD}@${process.env.POSTGRES_HOST}:${process.env.POSTGRES_PORT}/${process.env.POSTGRES_DB}`;
}
