import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { AppModule, configureHttpApp } from '@sabkuch/backend';
import request from 'supertest';

import { loadLocalEnv } from './load-local-env';

describe('API contract foundation', () => {
  let app: INestApplication;

  beforeAll(async () => {
    loadLocalEnv();
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleRef.createNestApplication();
    configureHttpApp(app);
    await app.init();
  });

  afterAll(async () => {
    if (app) {
      await app.close();
    }
  });

  it('returns the canonical success envelope for GET /api/v1/app-config', async () => {
    const response = await request(app.getHttpServer()).get('/api/v1/app-config').expect(200);
    expect(response.body.data.platforms).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ name: 'ANDROID' }),
        expect.objectContaining({ name: 'IOS' }),
      ]),
    );
    expect(response.body.meta.requestId).toBeDefined();
    expect(response.body.meta.serverTime).toMatch(/Z$/);
  });

  it('returns 401 problem+json for GET /api/v1/me without a bearer token', async () => {
    const response = await request(app.getHttpServer()).get('/api/v1/me').expect(401);
    expect(response.headers['content-type']).toMatch(/problem\+json/);
    expect(response.body.code).toBe('AUTH.TOKEN_INVALID');
  });

  it('returns 401 problem+json for GET /api/v1/buyers/me and /sellers/me without a bearer token', async () => {
    const buyer = await request(app.getHttpServer()).get('/api/v1/buyers/me').expect(401);
    expect(buyer.headers['content-type']).toMatch(/problem\+json/);
    expect(buyer.body.code).toBe('AUTH.TOKEN_INVALID');
    const seller = await request(app.getHttpServer()).get('/api/v1/sellers/me').expect(401);
    expect(seller.body.code).toBe('AUTH.TOKEN_INVALID');
  });

  it('returns 401 problem+json for GET /api/v1/admin/me without a bearer token', async () => {
    const response = await request(app.getHttpServer()).get('/api/v1/admin/me').expect(401);
    expect(response.headers['content-type']).toMatch(/problem\+json/);
    expect(response.body.code).toBe('AUTH.TOKEN_INVALID');
  });

  it('returns RFC 7807 problem+json for unknown API routes', async () => {
    const response = await request(app.getHttpServer()).get('/api/v1/not-implemented').expect(404);
    expect(response.headers['content-type']).toMatch(/problem\+json/);
    expect(response.body.code).toBe('RESOURCE.NOT_FOUND');
    expect(response.body.traceId).toBeDefined();
    expect(response.headers['x-request-id']).toBeDefined();
    expect(response.headers['x-correlation-id']).toBeDefined();
  });
});
