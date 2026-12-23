import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { AppModule, configureHttpApp } from '@sabkuch/backend';
import request from 'supertest';

import { loadLocalEnv } from './load-local-env';

describe('Health endpoints', () => {
  let app: INestApplication;

  beforeAll(async () => {
    loadLocalEnv();
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleRef.createNestApplication();
    app.enableShutdownHooks();
    configureHttpApp(app);
    await app.init();
  });

  afterAll(async () => {
    if (app) {
      await app.close();
    }
  });

  it('GET /health/live returns process liveness and request identifiers', async () => {
    const response = await request(app.getHttpServer()).get('/health/live').expect(200);

    expect(response.body).toEqual({ status: 'ok' });
    expect(response.headers['x-request-id']).toMatch(
      /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i,
    );
    expect(response.headers['x-correlation-id']).toBeDefined();
  });

  it('GET /health/ready returns ready when critical dependencies are up', async () => {
    const response = await request(app.getHttpServer()).get('/health/ready').expect(200);
    expect(response.body).toEqual({ status: 'ready' });
  });

  it('GET /health/dependencies returns a safe dependency breakdown', async () => {
    const response = await request(app.getHttpServer()).get('/health/dependencies').expect(200);
    expect(response.body.status).toBe('ready');
    expect(response.body.dependencies).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ name: 'postgres', critical: true }),
        expect.objectContaining({ name: 'redis', critical: true }),
        expect.objectContaining({ name: 'meilisearch', critical: false }),
      ]),
    );
    expect(JSON.stringify(response.body)).not.toMatch(/password|secret|token/i);
  });
});
