import { Controller, Get, Module, Param } from '@nestjs/common';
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
import {
  ObjectScope,
  RequireActiveRole,
  RequirePermissions,
} from '../../modules/identity/presentation/auth.decorators';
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
  requestId: 'req-m4',
  correlationId: 'corr-m4',
};

@Controller('authz-test')
class AuthzTestController {
  @Get('buyer')
  @RequirePermissions('buyer.profile.read')
  buyer() {
    return { ok: true };
  }

  @Get('seller')
  @RequireActiveRole('SELLER')
  @RequirePermissions('seller.purchase_order.read')
  seller() {
    return { ok: true };
  }

  @Get('admin')
  @RequirePermissions('admin.dashboard.read')
  admin() {
    return { ok: true };
  }

  @Get('seller-resource/:ownerUserId')
  @RequirePermissions('seller.purchase_order.read')
  @ObjectScope({ param: 'ownerUserId' })
  sellerResource(@Param('ownerUserId') ownerUserId: string) {
    return { ownerUserId };
  }
}

@Module({
  imports: [AppModule],
  controllers: [AuthzTestController],
})
class IdentityTestModule {}

describe('M4 identity and authorization', () => {
  let app: Awaited<ReturnType<typeof createApp>>['app'];
  let admin: IdentityAdminService;
  let key: TestKeySet;

  beforeAll(async () => {
    loadLocalEnv();
    const dataSource = new DataSource(createTypeOrmOptions(process.env.DATABASE_MIGRATION_URL!));
    await dataSource.initialize();
    await dataSource.runMigrations({ transaction: 'all' });
    await dataSource.destroy();

    key = await createTestKeySet('m4-kid');
    const created = await createApp(key);
    app = created.app;
    admin = created.admin;
  });

  afterAll(async () => {
    if (app) {
      await app.close();
    }
  });

  it('returns 401 problem+json for missing, malformed and ID tokens', async () => {
    const missing = await request(app.getHttpServer()).get('/api/v1/me').expect(401);
    expect(missing.headers['content-type']).toMatch(/problem\+json/);
    expect(missing.body.code).toBe('AUTH.TOKEN_INVALID');
    expect(JSON.stringify(missing.body)).not.toMatch(/jwt|jwks|signature|kid/i);

    await request(app.getHttpServer())
      .get('/api/v1/me')
      .set('Authorization', 'Token abc')
      .expect(401);

    const idToken = await signAccessToken({
      key,
      issuer,
      clientId: mobileClientId,
      sub: 'unused',
      jti: createUuidV7(),
      tokenUse: 'id',
    });
    await request(app.getHttpServer())
      .get('/api/v1/me')
      .set('Authorization', `Bearer ${idToken}`)
      .expect(401);
  });

  it('resolves an existing principal and fails closed when the mapping is missing', async () => {
    const sub = `sub-${createUuidV7()}`;
    const user = await admin.createPrincipal({
      cognitoSub: sub,
      identityKind: 'MOBILE',
      context: auditContext,
    });
    await admin.grantRole({
      actor: systemActor,
      targetUserId: user.userId,
      roleCode: 'BUYER',
      context: auditContext,
    });

    const token = await signAccessToken({
      key,
      issuer,
      clientId: mobileClientId,
      sub,
      jti: createUuidV7(),
    });
    const me = await request(app.getHttpServer())
      .get('/api/v1/me')
      .set('Authorization', `Bearer ${token}`)
      .expect(200);
    expect(me.body.data.userId).toBe(user.userId);
    expect(me.body.data.availableRoles).toEqual(['BUYER']);
    expect(JSON.stringify(me.body)).not.toMatch(/cognito|phone|email/i);

    const unknown = await signAccessToken({
      key,
      issuer,
      clientId: mobileClientId,
      sub: `missing-${createUuidV7()}`,
      jti: createUuidV7(),
    });
    await request(app.getHttpServer())
      .get('/api/v1/me')
      .set('Authorization', `Bearer ${unknown}`)
      .expect(401);
  });

  it('prevents duplicate Cognito subjects', async () => {
    const sub = `dup-${createUuidV7()}`;
    await admin.createPrincipal({ cognitoSub: sub, identityKind: 'MOBILE', context: auditContext });
    await expect(
      admin.createPrincipal({ cognitoSub: sub, identityKind: 'MOBILE', context: auditContext }),
    ).rejects.toThrow();
  });

  it('denies suspended and disabled principals even with a valid token', async () => {
    const suspended = await seedMobile('BUYER');
    await admin.setPrincipalStatus({
      actor: systemActor,
      targetUserId: suspended.user.userId,
      status: 'SUSPENDED',
      context: auditContext,
    });
    await request(app.getHttpServer())
      .get('/api/v1/me')
      .set('Authorization', `Bearer ${suspended.token}`)
      .expect(403);

    const disabled = await seedMobile('BUYER');
    await admin.setPrincipalStatus({
      actor: systemActor,
      targetUserId: disabled.user.userId,
      status: 'DISABLED',
      context: auditContext,
    });
    await request(app.getHttpServer())
      .get('/api/v1/me')
      .set('Authorization', `Bearer ${disabled.token}`)
      .expect(403);
  });

  it('enforces Buyer, Seller and Admin permissions and denies escalation', async () => {
    const buyer = await seedMobile('BUYER');
    await request(app.getHttpServer())
      .get('/api/v1/authz-test/buyer')
      .set('Authorization', `Bearer ${buyer.token}`)
      .expect(200);
    await request(app.getHttpServer())
      .get('/api/v1/authz-test/seller')
      .set('Authorization', `Bearer ${buyer.token}`)
      .expect(403);
    await request(app.getHttpServer())
      .get('/api/v1/authz-test/admin')
      .set('Authorization', `Bearer ${buyer.token}`)
      .expect(403);

    const seller = await seedMobile('SELLER', true);
    await request(app.getHttpServer())
      .post('/api/v1/session/active-role')
      .set('Authorization', `Bearer ${seller.token}`)
      .set('Idempotency-Key', createUuidV7())
      .send({ role: 'SELLER' })
      .expect(200);
    await request(app.getHttpServer())
      .get('/api/v1/authz-test/seller')
      .set('Authorization', `Bearer ${seller.token}`)
      .expect(200);
    await request(app.getHttpServer())
      .get('/api/v1/authz-test/admin')
      .set('Authorization', `Bearer ${seller.token}`)
      .expect(403);
    await request(app.getHttpServer())
      .get(`/api/v1/authz-test/seller-resource/${buyer.user.userId}`)
      .set('Authorization', `Bearer ${seller.token}`)
      .expect(403);
    await request(app.getHttpServer())
      .get(`/api/v1/authz-test/seller-resource/${seller.user.userId}`)
      .set('Authorization', `Bearer ${seller.token}`)
      .expect(200);

    const pendingSeller = await seedMobile('SELLER', false);
    await request(app.getHttpServer())
      .post('/api/v1/session/active-role')
      .set('Authorization', `Bearer ${pendingSeller.token}`)
      .set('Idempotency-Key', createUuidV7())
      .send({ role: 'SELLER' })
      .expect(403);

    const adminUser = await seedAdmin();
    await request(app.getHttpServer())
      .get('/api/v1/authz-test/admin')
      .set('Authorization', `Bearer ${adminUser.token}`)
      .expect(200);

    await expect(
      admin.grantRole({
        actor: { userId: buyer.user.userId, permissions: ['buyer.profile.read'] },
        targetUserId: buyer.user.userId,
        roleCode: 'SELLER',
        context: auditContext,
      }),
    ).rejects.toMatchObject({ code: 'ACCESS.RESOURCE_FORBIDDEN' });
  });

  it('denies revoked and inactive grants and missing authorization records', async () => {
    const buyer = await seedMobile('BUYER');
    await request(app.getHttpServer())
      .get('/api/v1/me')
      .set('Authorization', `Bearer ${buyer.token}`)
      .expect(200);
    await admin.revokeRole({
      actor: systemActor,
      targetUserId: buyer.user.userId,
      roleCode: 'BUYER',
      context: auditContext,
    });
    await request(app.getHttpServer())
      .get('/api/v1/authz-test/buyer')
      .set('Authorization', `Bearer ${buyer.token}`)
      .expect(401);

    const inactive = await seedMobile('BUYER');
    const client = new Client({ connectionString: process.env.DATABASE_MIGRATION_URL });
    await client.connect();
    try {
      await client.query(
        `UPDATE identity.role_grant SET status = 'INACTIVE' WHERE user_id = $1 AND role_code = 'BUYER'`,
        [inactive.user.userId],
      );
    } finally {
      await client.end();
    }
    await request(app.getHttpServer())
      .get('/api/v1/authz-test/buyer')
      .set('Authorization', `Bearer ${inactive.token}`)
      .expect(403);

    const noGrant = await admin.createPrincipal({
      cognitoSub: `nogrant-${createUuidV7()}`,
      identityKind: 'MOBILE',
      context: auditContext,
    });
    const token = await signAccessToken({
      key,
      issuer,
      clientId: mobileClientId,
      sub: noGrant.cognitoSub,
      jti: createUuidV7(),
    });
    await request(app.getHttpServer())
      .get('/api/v1/authz-test/buyer')
      .set('Authorization', `Bearer ${token}`)
      .expect(403);
  });

  it('rejects an expired application session even when the JWT is otherwise valid', async () => {
    const buyer = await seedMobile('BUYER');
    await request(app.getHttpServer())
      .get('/api/v1/me')
      .set('Authorization', `Bearer ${buyer.token}`)
      .expect(200);

    const client = new Client({ connectionString: process.env.DATABASE_MIGRATION_URL });
    await client.connect();
    try {
      await client.query(
        `UPDATE identity.session SET expires_at = now() - interval '1 minute' WHERE user_id = $1`,
        [buyer.user.userId],
      );
    } finally {
      await client.end();
    }

    const expired = await request(app.getHttpServer())
      .get('/api/v1/me')
      .set('Authorization', `Bearer ${buyer.token}`)
      .expect(401);
    expect(expired.body.code).toBe('AUTH.SESSION_REVOKED');
  });

  it('revokes the current session on logout without treating the JWT as instantly destroyed', async () => {
    const buyer = await seedMobile('BUYER');
    await request(app.getHttpServer())
      .post('/api/v1/auth/logout')
      .set('Authorization', `Bearer ${buyer.token}`)
      .set('Idempotency-Key', createUuidV7())
      .expect(200);
    const after = await request(app.getHttpServer())
      .get('/api/v1/me')
      .set('Authorization', `Bearer ${buyer.token}`)
      .expect(401);
    expect(after.body.code).toBe('AUTH.SESSION_REVOKED');
  });

  it('audits role assignment, revocation and suspension without storing tokens', async () => {
    const buyer = await seedMobile('BUYER');
    await admin.revokeRole({
      actor: systemActor,
      targetUserId: buyer.user.userId,
      roleCode: 'BUYER',
      context: auditContext,
    });
    await admin.setPrincipalStatus({
      actor: systemActor,
      targetUserId: buyer.user.userId,
      status: 'SUSPENDED',
      context: auditContext,
    });

    const client = new Client({ connectionString: process.env.DATABASE_MIGRATION_URL });
    await client.connect();
    try {
      const events = await client.query<{ event_type: string; after_ref: string | null }>(
        `SELECT event_type, after_ref FROM audit.audit_event
         WHERE target_id = $1 OR event_type LIKE 'identity.%'
         ORDER BY occurred_at DESC
         LIMIT 20`,
        [buyer.user.userId],
      );
      const types = events.rows.map((row) => row.event_type);
      expect(types).toEqual(
        expect.arrayContaining(['identity.role_grant.changed', 'identity.principal.suspended']),
      );
      expect(JSON.stringify(events.rows)).not.toMatch(/Bearer |eyJ/);

      await expect(
        client.query(`UPDATE audit.audit_event SET outcome = 'TAMPER' WHERE target_id = $1`, [
          buyer.user.userId,
        ]),
      ).rejects.toThrow(/append-only/);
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
});

async function createApp(key: TestKeySet) {
  const moduleRef = await Test.createTestingModule({
    imports: [IdentityTestModule],
  })
    .overrideProvider(JWKS_PROVIDER)
    .useValue(new StaticJwksProvider({ keys: [key.publicJwk] }))
    .compile();
  const app = moduleRef.createNestApplication();
  configureHttpApp(app);
  await app.init();
  return { app, admin: app.get(IdentityAdminService) };
}
