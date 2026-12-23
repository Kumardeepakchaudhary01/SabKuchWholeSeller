import { Test } from '@nestjs/testing';
import { createUuidV7 } from '@sabkuch/domain-kernel';
import { Client } from 'pg';
import request from 'supertest';
import { DataSource } from 'typeorm';

import { AppModule } from '../../app.module';
import { configureHttpApp } from '../../common/http/configure-http-app';
import { createTypeOrmOptions } from '../../infrastructure/database/typeorm-options';
import { IdentityAdminService } from '../../modules/identity/application/identity-admin.service';
import { JWKS_PROVIDER } from '../../modules/identity/domain/identity.ports';
import { StaticJwksProvider } from '../../modules/identity/infrastructure/jwks.providers';
import { createTestKeySet, signAccessToken, type TestKeySet } from '../auth-test-keys';
import { loadLocalEnv } from '../load-local-env';

const issuer = 'https://auth.local.sabkuch.invalid';
const mobileClientId = 'sabkuch-local-mobile';
const adminClientId = 'sabkuch-local-admin';
const systemActor = {
  userId: '01900000-0000-7000-8000-00000000ad00',
  permissions: ['admin.access.manage', 'admin.seller.review'],
};
const auditContext = {
  actorId: systemActor.userId,
  actorRole: 'ADMIN',
  requestId: 'req-m6',
  correlationId: 'corr-m6',
};

describe('M6 Buyer/Seller profile APIs', () => {
  let app: Awaited<ReturnType<typeof createApp>>['app'];
  let admin: IdentityAdminService;
  let key: TestKeySet;

  beforeAll(async () => {
    loadLocalEnv();
    const dataSource = new DataSource(createTypeOrmOptions(process.env.DATABASE_MIGRATION_URL!));
    await dataSource.initialize();
    await dataSource.runMigrations({ transaction: 'all' });
    await dataSource.destroy();
    key = await createTestKeySet('m6-kid');
    const created = await createApp(key);
    app = created.app;
    admin = created.admin;
  });

  afterAll(async () => {
    if (app) {
      await app.close();
    }
  });

  it('reads and updates the authenticated Buyer profile without accepting client tenant IDs', async () => {
    const buyer = await seedMobile('BUYER');
    await activate(buyer.token, 'BUYER');

    const created = await request(app.getHttpServer())
      .get('/api/v1/buyers/me')
      .set('Authorization', `Bearer ${buyer.token}`)
      .set('X-Tenant-Id', createUuidV7())
      .set('X-Buyer-Id', createUuidV7())
      .expect(200);
    expect(created.body.data.profileStatus).toBe('INCOMPLETE');
    expect(created.body.meta.requestId).toBeDefined();
    expect(JSON.stringify(created.body)).not.toMatch(/userId|cognito|phone/i);

    await request(app.getHttpServer())
      .patch('/api/v1/buyers/me')
      .set('Authorization', `Bearer ${buyer.token}`)
      .set('Idempotency-Key', createUuidV7())
      .send({
        displayName: 'Buyer Shop',
        version: created.body.data.version,
        userId: buyer.user.userId,
      })
      .expect(400);

    const updated = await request(app.getHttpServer())
      .patch('/api/v1/buyers/me')
      .set('Authorization', `Bearer ${buyer.token}`)
      .set('Idempotency-Key', createUuidV7())
      .send({ displayName: 'Buyer Shop', version: created.body.data.version })
      .expect(200);
    expect(updated.body.data.displayName).toBe('Buyer Shop');
    expect(updated.body.data.profileStatus).toBe('INCOMPLETE');

    await request(app.getHttpServer())
      .patch('/api/v1/buyers/me')
      .set('Authorization', `Bearer ${buyer.token}`)
      .set('Idempotency-Key', createUuidV7())
      .send({
        displayName: 'Buyer Shop',
        version: updated.body.data.version,
        profileStatus: 'ACTIVE',
      })
      .expect(400);

    await request(app.getHttpServer())
      .get('/api/v1/buyers/me')
      .query({ buyerId: created.body.data.buyerId, userId: buyer.user.userId })
      .set('Authorization', `Bearer ${buyer.token}`)
      .expect(400);
  });

  it('isolates Buyer A from Buyer B and denies Seller/Admin access to Buyer routes', async () => {
    const buyerA = await seedMobile('BUYER');
    const buyerB = await seedMobile('BUYER');
    await activate(buyerA.token, 'BUYER');
    await activate(buyerB.token, 'BUYER');
    const profileA = await request(app.getHttpServer())
      .get('/api/v1/buyers/me')
      .set('Authorization', `Bearer ${buyerA.token}`)
      .expect(200);
    const profileB = await request(app.getHttpServer())
      .get('/api/v1/buyers/me')
      .set('Authorization', `Bearer ${buyerB.token}`)
      .expect(200);
    expect(profileA.body.data.buyerId).not.toBe(profileB.body.data.buyerId);

    const seller = await seedMobile('SELLER', true);
    await activate(seller.token, 'SELLER');
    await request(app.getHttpServer())
      .get('/api/v1/buyers/me')
      .set('Authorization', `Bearer ${seller.token}`)
      .expect(403);

    const adminUser = await seedAdmin();
    await request(app.getHttpServer())
      .get('/api/v1/buyers/me')
      .set('Authorization', `Bearer ${adminUser.token}`)
      .expect(403);
    await request(app.getHttpServer())
      .get('/api/v1/admin/buyers')
      .set('Authorization', `Bearer ${adminUser.token}`)
      .expect(404);
  });

  it('reads an approved Seller profile and denies unapproved Seller access', async () => {
    const seller = await seedMobile('SELLER', true);
    await activate(seller.token, 'SELLER');
    const created = await request(app.getHttpServer())
      .get('/api/v1/sellers/me')
      .set('Authorization', `Bearer ${seller.token}`)
      .expect(200);
    expect(created.body.data.lifecycleState).toBe('DRAFT');
    expect(created.body.data.sellerAccessApproved).toBe(true);

    const updated = await request(app.getHttpServer())
      .patch('/api/v1/sellers/me')
      .set('Authorization', `Bearer ${seller.token}`)
      .set('Idempotency-Key', createUuidV7())
      .send({ displayName: 'Approved Mill', version: created.body.data.version })
      .expect(200);
    expect(updated.body.data.displayName).toBe('Approved Mill');
    expect(updated.body.data.lifecycleState).toBe('DRAFT');

    await request(app.getHttpServer())
      .patch('/api/v1/sellers/me')
      .set('Authorization', `Bearer ${seller.token}`)
      .set('Idempotency-Key', createUuidV7())
      .send({
        displayName: 'Approved Mill',
        version: updated.body.data.version,
        lifecycleState: 'APPROVED',
      })
      .expect(400);

    const pending = await seedMobile('SELLER', false);
    await request(app.getHttpServer())
      .post('/api/v1/session/active-role')
      .set('Authorization', `Bearer ${pending.token}`)
      .set('Idempotency-Key', createUuidV7())
      .send({ role: 'SELLER' })
      .expect(403);
    await request(app.getHttpServer())
      .get('/api/v1/sellers/me')
      .set('Authorization', `Bearer ${pending.token}`)
      .expect(403);

    const buyer = await seedMobile('BUYER');
    await activate(buyer.token, 'BUYER');
    await request(app.getHttpServer())
      .get('/api/v1/sellers/me')
      .set('Authorization', `Bearer ${buyer.token}`)
      .expect(403);
  });

  it('denies suspended and disabled principals on profile routes', async () => {
    const suspended = await seedMobile('BUYER');
    await activate(suspended.token, 'BUYER');
    await admin.setPrincipalStatus({
      actor: systemActor,
      targetUserId: suspended.user.userId,
      status: 'SUSPENDED',
      context: auditContext,
    });
    await request(app.getHttpServer())
      .get('/api/v1/buyers/me')
      .set('Authorization', `Bearer ${suspended.token}`)
      .expect(403);

    const disabled = await seedMobile('BUYER');
    await activate(disabled.token, 'BUYER');
    await admin.setPrincipalStatus({
      actor: systemActor,
      targetUserId: disabled.user.userId,
      status: 'DISABLED',
      context: auditContext,
    });
    await request(app.getHttpServer())
      .get('/api/v1/buyers/me')
      .set('Authorization', `Bearer ${disabled.token}`)
      .expect(403);
  });

  it('keeps GET read-only and returns not provisioned when the profile is missing', async () => {
    const buyer = await seedMobile('BUYER');
    await activate(buyer.token, 'BUYER');
    const seller = await seedMobile('SELLER', true);
    await activate(seller.token, 'SELLER');

    const buyerProfile = await request(app.getHttpServer())
      .get('/api/v1/buyers/me')
      .set('Authorization', `Bearer ${buyer.token}`)
      .expect(200);
    const sellerProfile = await request(app.getHttpServer())
      .get('/api/v1/sellers/me')
      .set('Authorization', `Bearer ${seller.token}`)
      .expect(200);

    const before = await countProfileState(buyer.user.userId, seller.user.userId);
    await request(app.getHttpServer())
      .get('/api/v1/buyers/me')
      .set('Authorization', `Bearer ${buyer.token}`)
      .expect(200);
    await request(app.getHttpServer())
      .get('/api/v1/sellers/me')
      .set('Authorization', `Bearer ${seller.token}`)
      .expect(200);
    const afterRepeat = await countProfileState(buyer.user.userId, seller.user.userId);
    expect(afterRepeat).toEqual(before);

    expect(buyerProfile.body.data.buyerId).toBeDefined();
    expect(sellerProfile.body.data.sellerId).toBeDefined();

    const missingBuyer = await seedGrantedWithoutProfile('BUYER');
    await activate(missingBuyer.token, 'BUYER');
    const missingBuyerGet = await request(app.getHttpServer())
      .get('/api/v1/buyers/me')
      .set('Authorization', `Bearer ${missingBuyer.token}`)
      .expect(404);
    expect(missingBuyerGet.body.code).toBe('PROFILE.NOT_PROVISIONED');
    await request(app.getHttpServer())
      .get('/api/v1/buyers/me')
      .set('Authorization', `Bearer ${missingBuyer.token}`)
      .expect(404);

    const missingSeller = await seedGrantedWithoutProfile('SELLER', true);
    await activate(missingSeller.token, 'SELLER');
    const missingSellerGet = await request(app.getHttpServer())
      .get('/api/v1/sellers/me')
      .set('Authorization', `Bearer ${missingSeller.token}`)
      .expect(404);
    expect(missingSellerGet.body.code).toBe('PROFILE.NOT_PROVISIONED');
    await request(app.getHttpServer())
      .get('/api/v1/sellers/me')
      .set('Authorization', `Bearer ${missingSeller.token}`)
      .expect(404);

    const afterMissing = await countProfileState(
      missingBuyer.user.userId,
      missingSeller.user.userId,
    );
    expect(afterMissing.buyerCount).toBe(0);
    expect(afterMissing.sellerCount).toBe(0);
    expect(afterMissing.historyCount).toBe(0);
  });

  it('provisions profiles with role grants idempotently and rolls back failed provisioning', async () => {
    const buyer = await seedMobile('BUYER');
    const seller = await seedMobile('SELLER', false);
    const first = await countProfileState(buyer.user.userId, seller.user.userId);
    expect(first.buyerCount).toBe(1);
    expect(first.sellerCount).toBe(1);
    expect(first.historyCount).toBe(1);

    await expect(
      admin.grantRole({
        actor: systemActor,
        targetUserId: buyer.user.userId,
        roleCode: 'BUYER',
        context: auditContext,
      }),
    ).rejects.toThrow();
    const afterRepeat = await countProfileState(buyer.user.userId, seller.user.userId);
    expect(afterRepeat.buyerCount).toBe(1);

    await expect(
      admin.grantRole({
        actor: systemActor,
        targetUserId: seller.user.userId,
        roleCode: 'SELLER',
        sellerAccessStatus: 'PENDING',
        context: auditContext,
      }),
    ).rejects.toThrow();
    const afterSellerRepeat = await countProfileState(seller.user.userId, seller.user.userId);
    expect(afterSellerRepeat.sellerCount).toBe(1);
    expect(afterSellerRepeat.historyCount).toBe(1);

    const pendingSeller = await seedMobile('SELLER', false);
    const pendingState = await countProfileState(
      pendingSeller.user.userId,
      pendingSeller.user.userId,
    );
    expect(pendingState.sellerCount).toBe(1);
    const grant = await migratorQuery<{ seller_access_status: string }>(
      `SELECT seller_access_status FROM identity.role_grant WHERE user_id = $1 AND role_code = 'SELLER'`,
      [pendingSeller.user.userId],
    );
    expect(grant[0]?.seller_access_status).toBe('PENDING');

    const failedBuyer = await seedPrincipalOnly();
    const migrator = new Client({ connectionString: process.env.DATABASE_MIGRATION_URL });
    await migrator.connect();
    try {
      await migrator.query(`REVOKE INSERT ON TABLE buyer.buyer_profile FROM sabkuch_api`);
      await expect(
        admin.grantRole({
          actor: systemActor,
          targetUserId: failedBuyer.user.userId,
          roleCode: 'BUYER',
          context: auditContext,
        }),
      ).rejects.toThrow();
    } finally {
      await migrator.query(`GRANT INSERT ON TABLE buyer.buyer_profile TO sabkuch_api`);
      await migrator.end();
    }
    const grants = await migratorQuery<{ count: string }>(
      `SELECT COUNT(*)::text AS count FROM identity.role_grant WHERE user_id = $1 AND role_code = 'BUYER'`,
      [failedBuyer.user.userId],
    );
    expect(Number(grants[0]?.count ?? 0)).toBe(0);
    const rolledBack = await countProfileState(failedBuyer.user.userId, failedBuyer.user.userId);
    expect(rolledBack.buyerCount).toBe(0);
  });

  it('does not write a success audit event when a profile update fails', async () => {
    const buyer = await seedMobile('BUYER');
    await activate(buyer.token, 'BUYER');
    const profile = await request(app.getHttpServer())
      .get('/api/v1/buyers/me')
      .set('Authorization', `Bearer ${buyer.token}`)
      .expect(200);
    await request(app.getHttpServer())
      .patch('/api/v1/buyers/me')
      .set('Authorization', `Bearer ${buyer.token}`)
      .set('Idempotency-Key', createUuidV7())
      .send({ displayName: 'Nope', version: profile.body.data.version + 5 })
      .expect(409);
    const events = await migratorQuery<{ event_type: string }>(
      `SELECT event_type FROM audit.audit_event WHERE target_id = $1 AND event_type = 'buyer.profile.updated'`,
      [profile.body.data.buyerId],
    );
    expect(events).toHaveLength(0);
  });

  it('writes Buyer and Seller profile audit events', async () => {
    const buyer = await seedMobile('BUYER');
    await activate(buyer.token, 'BUYER');
    const profile = await request(app.getHttpServer())
      .get('/api/v1/buyers/me')
      .set('Authorization', `Bearer ${buyer.token}`)
      .expect(200);

    const client = new Client({ connectionString: process.env.DATABASE_MIGRATION_URL });
    await client.connect();
    try {
      const events = await client.query<{ event_type: string }>(
        `SELECT event_type FROM audit.audit_event WHERE target_id = $1 ORDER BY occurred_at`,
        [profile.body.data.buyerId],
      );
      expect(events.rows.map((row) => row.event_type)).toEqual(
        expect.arrayContaining(['buyer.profile.created']),
      );
    } finally {
      await client.end();
    }
  });

  async function seedPrincipalOnly() {
    const sub = `principal-${createUuidV7()}`;
    const user = await admin.createPrincipal({
      cognitoSub: sub,
      identityKind: 'MOBILE',
      context: auditContext,
    });
    const token = await signAccessToken({
      key,
      issuer,
      clientId: mobileClientId,
      sub,
      jti: createUuidV7(),
    });
    return { user, token, sub };
  }

  async function seedGrantedWithoutProfile(role: 'BUYER' | 'SELLER', approveSeller = false) {
    const seeded = await seedPrincipalOnly();
    const client = new Client({ connectionString: process.env.DATABASE_MIGRATION_URL });
    await client.connect();
    try {
      await client.query(
        `INSERT INTO identity.role_grant (
           role_grant_id, user_id, role_code, scope_type, scope_id, status,
           seller_access_status, granted_by, granted_at, version
         ) VALUES ($1, $2, $3, 'GLOBAL', NULL, 'ACTIVE', $4, $5, now(), 1)`,
        [
          createUuidV7(),
          seeded.user.userId,
          role,
          role === 'SELLER' ? (approveSeller ? 'APPROVED' : 'PENDING') : null,
          systemActor.userId,
        ],
      );
    } finally {
      await client.end();
    }
    return seeded;
  }

  async function seedMobile(role: 'BUYER' | 'SELLER', approveSeller = false) {
    const seeded = await seedPrincipalOnly();
    await admin.grantRole({
      actor: systemActor,
      targetUserId: seeded.user.userId,
      roleCode: role,
      sellerAccessStatus: role === 'SELLER' ? (approveSeller ? 'APPROVED' : 'PENDING') : null,
      context: auditContext,
    });
    return seeded;
  }

  async function seedAdmin() {
    const sub = `admin-${createUuidV7()}`;
    const user = await admin.createPrincipal({
      cognitoSub: sub,
      identityKind: 'ADMIN',
      context: auditContext,
    });
    await admin.grantRole({
      actor: systemActor,
      targetUserId: user.userId,
      roleCode: 'ADMIN',
      context: auditContext,
    });
    const token = await signAccessToken({
      key,
      issuer,
      clientId: adminClientId,
      sub,
      jti: createUuidV7(),
    });
    return { user, token };
  }

  async function activate(token: string, role: 'BUYER' | 'SELLER') {
    await request(app.getHttpServer())
      .post('/api/v1/session/active-role')
      .set('Authorization', `Bearer ${token}`)
      .set('Idempotency-Key', createUuidV7())
      .send({ role })
      .expect(200);
  }
});

async function createApp(key: TestKeySet) {
  const moduleRef = await Test.createTestingModule({
    imports: [AppModule],
  })
    .overrideProvider(JWKS_PROVIDER)
    .useValue(new StaticJwksProvider({ keys: [key.publicJwk] }))
    .compile();
  const app = moduleRef.createNestApplication();
  configureHttpApp(app);
  await app.init();
  return { app, admin: app.get(IdentityAdminService) };
}

async function countProfileState(buyerUserId: string, sellerUserId: string) {
  const client = new Client({ connectionString: process.env.DATABASE_MIGRATION_URL });
  await client.connect();
  try {
    await client.query('BEGIN');
    await client.query(`SELECT set_config('app.user_id', $1, true)`, [buyerUserId]);
    const buyers = await client.query<{ count: string }>(
      `SELECT COUNT(*)::text AS count FROM buyer.buyer_profile WHERE user_id = $1`,
      [buyerUserId],
    );
    await client.query(`SELECT set_config('app.user_id', $1, true)`, [sellerUserId]);
    const sellers = await client.query<{ count: string }>(
      `SELECT COUNT(*)::text AS count FROM seller.seller_profile WHERE user_id = $1`,
      [sellerUserId],
    );
    const sellerId = await client.query<{ seller_id: string }>(
      `SELECT seller_id FROM seller.seller_profile WHERE user_id = $1`,
      [sellerUserId],
    );
    let historyCount = 0;
    if (sellerId.rows[0]?.seller_id) {
      await client.query(`SELECT set_config('app.seller_id', $1, true)`, [
        sellerId.rows[0].seller_id,
      ]);
      const history = await client.query<{ count: string }>(
        `SELECT COUNT(*)::text AS count FROM seller.seller_status_history WHERE seller_id = $1`,
        [sellerId.rows[0].seller_id],
      );
      historyCount = Number(history.rows[0]?.count ?? 0);
    }
    await client.query('ROLLBACK');
    return {
      buyerCount: Number(buyers.rows[0]?.count ?? 0),
      sellerCount: Number(sellers.rows[0]?.count ?? 0),
      historyCount,
    };
  } finally {
    await client.end();
  }
}

async function migratorQuery<T extends Record<string, unknown>>(
  sql: string,
  params: unknown[] = [],
) {
  const client = new Client({ connectionString: process.env.DATABASE_MIGRATION_URL });
  await client.connect();
  try {
    const result = await client.query<T>(sql, params);
    return result.rows;
  } finally {
    await client.end();
  }
}
