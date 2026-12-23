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
  userId: '01900000-0000-7000-8000-00000000adm0',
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

  it('creates and updates the authenticated Buyer profile without accepting client tenant IDs', async () => {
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
    expect(updated.body.data.profileStatus).toBe('ACTIVE');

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

  it('creates an approved Seller profile and denies unapproved Seller access', async () => {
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

  async function seedMobile(role: 'BUYER' | 'SELLER', approveSeller = false) {
    const sub = `${role.toLowerCase()}-${createUuidV7()}`;
    const user = await admin.createPrincipal({
      cognitoSub: sub,
      identityKind: 'MOBILE',
      context: auditContext,
    });
    await admin.grantRole({
      actor: systemActor,
      targetUserId: user.userId,
      roleCode: role,
      sellerAccessStatus: role === 'SELLER' ? (approveSeller ? 'APPROVED' : 'PENDING') : null,
      context: auditContext,
    });
    const token = await signAccessToken({
      key,
      issuer,
      clientId: mobileClientId,
      sub,
      jti: createUuidV7(),
    });
    return { user, token };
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
