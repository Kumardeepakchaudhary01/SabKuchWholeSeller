import { Controller, Get, Module } from '@nestjs/common';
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
import { AdminOnly, RequirePermissions } from '../../modules/identity/presentation/auth.decorators';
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
  requestId: 'req-m5',
  correlationId: 'corr-m5',
};

@Controller('admin-authz-test')
@AdminOnly()
class AdminAuthzTestController {
  @Get('finance')
  @RequirePermissions('admin.finance.read')
  finance() {
    return { ok: true };
  }
}

@Module({
  imports: [AppModule],
  controllers: [AdminAuthzTestController],
})
class AdminBffTestModule {}

describe('M5 Admin BFF', () => {
  let app: Awaited<ReturnType<typeof createApp>>['app'];
  let admin: IdentityAdminService;
  let key: TestKeySet;

  beforeAll(async () => {
    loadLocalEnv();
    const dataSource = new DataSource(createTypeOrmOptions(process.env.DATABASE_MIGRATION_URL!));
    await dataSource.initialize();
    await dataSource.runMigrations({ transaction: 'all' });
    await dataSource.destroy();

    key = await createTestKeySet('m5-kid');
    const created = await createApp(key);
    app = created.app;
    admin = created.admin;
  });

  afterAll(async () => {
    if (app) {
      await app.close();
    }
  });

  it('rejects missing, ID and Buyer/Seller tokens on Admin routes', async () => {
    await request(app.getHttpServer()).get('/api/v1/admin/me').expect(401);

    const buyer = await seedMobile('BUYER');
    await request(app.getHttpServer())
      .get('/api/v1/admin/me')
      .set('Authorization', `Bearer ${buyer.token}`)
      .expect(403);

    const seller = await seedMobile('SELLER');
    await request(app.getHttpServer())
      .get('/api/v1/admin/overview')
      .set('Authorization', `Bearer ${seller.token}`)
      .expect(403);

    const idToken = await signAccessToken({
      key,
      issuer,
      clientId: adminClientId,
      sub: 'unused-admin',
      jti: createUuidV7(),
      tokenUse: 'id',
    });
    await request(app.getHttpServer())
      .get('/api/v1/admin/me')
      .set('Authorization', `Bearer ${idToken}`)
      .expect(401);

    const expired = await signAccessToken({
      key,
      issuer,
      clientId: adminClientId,
      sub: 'unused-admin',
      jti: createUuidV7(),
      expiresInSec: -60,
    });
    await request(app.getHttpServer())
      .get('/api/v1/admin/me')
      .set('Authorization', `Bearer ${expired}`)
      .expect(401);

    const otherKey = await createTestKeySet('m5-other-kid');
    const forged = await signAccessToken({
      key: otherKey,
      issuer,
      clientId: adminClientId,
      sub: 'unused-admin',
      jti: createUuidV7(),
    });
    await request(app.getHttpServer())
      .get('/api/v1/admin/me')
      .set('Authorization', `Bearer ${forged}`)
      .expect(401);

    const missingMapping = await signAccessToken({
      key,
      issuer,
      clientId: adminClientId,
      sub: `missing-admin-${createUuidV7()}`,
      jti: createUuidV7(),
    });
    await request(app.getHttpServer())
      .get('/api/v1/admin/me')
      .set('Authorization', `Bearer ${missingMapping}`)
      .expect(401);
  });

  it('returns Admin me, permission-aware navigation and supported overview data', async () => {
    const adminUser = await seedAdmin();
    const me = await request(app.getHttpServer())
      .get('/api/v1/admin/me')
      .set('Authorization', `Bearer ${adminUser.token}`)
      .set('X-Request-Id', createUuidV7())
      .expect(200);
    expect(me.body.data.identityKind).toBe('ADMIN');
    expect(me.body.data.userId).toBe(adminUser.user.userId);
    expect(me.body.meta.requestId).toBeDefined();
    expect(me.body.meta.serverTime).toMatch(/Z$/);
    expect(JSON.stringify(me.body)).not.toMatch(/cognito|phone|email|token/i);

    const navigation = await request(app.getHttpServer())
      .get('/api/v1/admin/navigation')
      .set('Authorization', `Bearer ${adminUser.token}`)
      .expect(200);
    expect(navigation.body.data.items.map((item: { label: string }) => item.label)).toEqual([
      'Overview',
      'Buyers',
      'Sellers & Verification',
      'Orders & Fulfilment',
      'Finance',
      'Risk, Access & Settings',
    ]);
    expect(navigation.body.data.items.map((item: { label: string }) => item.label)).not.toContain(
      'Products & Catalogue',
    );

    const overview = await request(app.getHttpServer())
      .get('/api/v1/admin/overview')
      .set('Authorization', `Bearer ${adminUser.token}`)
      .expect(200);
    expect(overview.body.data.identity.available).toBe(true);
    expect(
      overview.body.data.featureFlags.flags.every((flag: { enabled: boolean }) => !flag.enabled),
    ).toBe(true);
    expect(
      overview.body.data.deferredMetrics.map((item: { metric: string }) => item.metric),
    ).toEqual(
      expect.arrayContaining(['gmv', 'paymentCollection', 'sellerPayable', 'sellerPayout']),
    );
    expect(JSON.stringify(overview.body.data)).not.toMatch(/"gmv":\s*[0-9]/);
  });

  it('denies suspended and disabled Admin identities and revoked sessions', async () => {
    const suspended = await seedAdmin();
    await admin.setPrincipalStatus({
      actor: systemActor,
      targetUserId: suspended.user.userId,
      status: 'SUSPENDED',
      context: auditContext,
    });
    await request(app.getHttpServer())
      .get('/api/v1/admin/me')
      .set('Authorization', `Bearer ${suspended.token}`)
      .expect(403);

    const disabled = await seedAdmin();
    await admin.setPrincipalStatus({
      actor: systemActor,
      targetUserId: disabled.user.userId,
      status: 'DISABLED',
      context: auditContext,
    });
    await request(app.getHttpServer())
      .get('/api/v1/admin/me')
      .set('Authorization', `Bearer ${disabled.token}`)
      .expect(403);

    const revoked = await seedAdmin();
    await request(app.getHttpServer())
      .post('/api/v1/auth/logout')
      .set('Authorization', `Bearer ${revoked.token}`)
      .set('Idempotency-Key', createUuidV7())
      .expect(200);
    const after = await request(app.getHttpServer())
      .get('/api/v1/admin/me')
      .set('Authorization', `Bearer ${revoked.token}`)
      .expect(401);
    expect(after.body.code).toBe('AUTH.SESSION_REVOKED');
  });

  it('validates Admin query parameters and rejects mass assignment', async () => {
    const adminUser = await seedAdmin();
    const invalidPage = await request(app.getHttpServer())
      .get('/api/v1/admin/overview')
      .query({ pageSize: 201 })
      .set('Authorization', `Bearer ${adminUser.token}`)
      .expect(400);
    expect(invalidPage.body.code).toBe('API.VALIDATION_ERROR');
    expect(invalidPage.body.fieldErrors.length).toBeGreaterThan(0);

    await request(app.getHttpServer())
      .get('/api/v1/admin/overview')
      .query({ cursor: 'bad cursor' })
      .set('Authorization', `Bearer ${adminUser.token}`)
      .expect(400);

    await request(app.getHttpServer())
      .get('/api/v1/admin/overview')
      .query({ sort: 'password' })
      .set('Authorization', `Bearer ${adminUser.token}`)
      .expect(400);

    await request(app.getHttpServer())
      .get('/api/v1/admin/me')
      .query({ userId: adminUser.user.userId, role: 'ADMIN' })
      .set('Authorization', `Bearer ${adminUser.token}`)
      .expect(400);
  });

  it('denies Admin overview when dashboard permission is removed', async () => {
    const adminUser = await seedAdmin();
    await request(app.getHttpServer())
      .get('/api/v1/admin/overview')
      .set('Authorization', `Bearer ${adminUser.token}`)
      .expect(200);

    const client = new Client({ connectionString: process.env.DATABASE_MIGRATION_URL });
    await client.connect();
    try {
      await client.query(
        `DELETE FROM identity.role_permission WHERE role_code = 'ADMIN' AND permission_code = 'admin.dashboard.read'`,
      );
      await request(app.getHttpServer())
        .get('/api/v1/admin/overview')
        .set('Authorization', `Bearer ${adminUser.token}`)
        .expect(403);
    } finally {
      await client.query(
        `INSERT INTO identity.role_permission (role_code, permission_code)
         VALUES ('ADMIN', 'admin.dashboard.read')
         ON CONFLICT DO NOTHING`,
      );
      await client.end();
    }
  });

  it('denies an Admin principal that has no Admin role grant', async () => {
    const sub = `admin-nogrant-${createUuidV7()}`;
    await admin.createPrincipal({
      cognitoSub: sub,
      identityKind: 'ADMIN',
      context: auditContext,
    });
    const token = await signAccessToken({
      key,
      issuer,
      clientId: adminClientId,
      sub,
      jti: createUuidV7(),
    });
    await request(app.getHttpServer())
      .get('/api/v1/admin/navigation')
      .set('Authorization', `Bearer ${token}`)
      .expect(403);
  });

  it('denies Admin finance access when the permission grant is removed', async () => {
    const adminUser = await seedAdmin();
    await request(app.getHttpServer())
      .get('/api/v1/admin-authz-test/finance')
      .set('Authorization', `Bearer ${adminUser.token}`)
      .expect(200);

    const client = new Client({ connectionString: process.env.DATABASE_MIGRATION_URL });
    await client.connect();
    try {
      await client.query(
        `DELETE FROM identity.role_permission WHERE role_code = 'ADMIN' AND permission_code = 'admin.finance.read'`,
      );
      await request(app.getHttpServer())
        .get('/api/v1/admin-authz-test/finance')
        .set('Authorization', `Bearer ${adminUser.token}`)
        .expect(403);
      const navigation = await request(app.getHttpServer())
        .get('/api/v1/admin/navigation')
        .set('Authorization', `Bearer ${adminUser.token}`)
        .expect(200);
      expect(navigation.body.data.items.map((item: { label: string }) => item.label)).not.toContain(
        'Finance',
      );
    } finally {
      await client.query(
        `INSERT INTO identity.role_permission (role_code, permission_code)
         VALUES ('ADMIN', 'admin.finance.read')
         ON CONFLICT DO NOTHING`,
      );
      await client.end();
    }
  });

  it('audits overview reads with actor and correlation context and without tokens', async () => {
    const adminUser = await seedAdmin();
    const correlationId = createUuidV7();
    await request(app.getHttpServer())
      .get('/api/v1/admin/overview')
      .set('Authorization', `Bearer ${adminUser.token}`)
      .set('X-Correlation-Id', correlationId)
      .expect(200);

    const client = new Client({ connectionString: process.env.DATABASE_MIGRATION_URL });
    await client.connect();
    try {
      const events = await client.query<{
        actor_id: string;
        correlation_id: string;
        event_type: string;
      }>(
        `SELECT actor_id, correlation_id, event_type
         FROM audit.audit_event
         WHERE actor_id = $1 AND event_type = 'admin.dashboard.view'
         ORDER BY occurred_at DESC
         LIMIT 5`,
        [adminUser.user.userId],
      );
      expect(events.rows.length).toBeGreaterThan(0);
      expect(events.rows[0]?.correlation_id).toBe(correlationId);
      expect(JSON.stringify(events.rows)).not.toMatch(/Bearer |eyJ/);
      const duplicates = await client.query<{ count: string }>(
        `SELECT COUNT(*)::text AS count
         FROM audit.audit_event
         WHERE actor_id = $1 AND event_type = 'admin.dashboard.view' AND correlation_id = $2`,
        [adminUser.user.userId, correlationId],
      );
      expect(duplicates.rows[0]?.count).toBe('1');
    } finally {
      await client.end();
    }
  });

  it('does not emit CORS allow-origin headers for arbitrary browser origins', async () => {
    const response = await request(app.getHttpServer())
      .get('/api/v1/admin/me')
      .set('Origin', 'https://evil.example.invalid')
      .expect(401);
    expect(response.headers['access-control-allow-origin']).toBeUndefined();
  });

  async function seedMobile(role: 'BUYER' | 'SELLER') {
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
      sellerAccessStatus: role === 'SELLER' ? 'APPROVED' : null,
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
});

async function createApp(key: TestKeySet) {
  const moduleRef = await Test.createTestingModule({
    imports: [AdminBffTestModule],
  })
    .overrideProvider(JWKS_PROVIDER)
    .useValue(new StaticJwksProvider({ keys: [key.publicJwk] }))
    .compile();
  const app = moduleRef.createNestApplication();
  configureHttpApp(app);
  await app.init();
  return { app, admin: app.get(IdentityAdminService) };
}
