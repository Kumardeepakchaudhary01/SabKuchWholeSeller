import { Body, Controller, Module, Post } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { createUuidV7 } from '@sabkuch/domain-kernel';
import { IsInt, Min } from 'class-validator';
import request from 'supertest';

import { AppModule } from '../../app.module';
import { configureHttpApp } from '../../common/http/configure-http-app';
import { Public } from '../../modules/identity/presentation/auth.decorators';
import { loadLocalEnv } from '../load-local-env';

class FoundationCommandDto {
  @IsInt()
  @Min(1)
  quantity!: number;
}

@Public()
@Controller('foundation-test')
class FoundationTestController {
  @Post()
  create(@Body() body: FoundationCommandDto): { id: string; quantity: number } {
    return { id: createUuidV7(), quantity: body.quantity };
  }
}

@Module({
  imports: [AppModule],
  controllers: [FoundationTestController],
})
class FoundationTestModule {}

describe('API foundation HTTP contract', () => {
  let app: Awaited<ReturnType<typeof createApp>>;

  beforeAll(async () => {
    loadLocalEnv();
    app = await createApp();
  });

  afterAll(async () => {
    await app.close();
  });

  it('returns RFC 7807 problem+json for unknown routes', async () => {
    const response = await request(app.getHttpServer()).get('/api/v1/missing-route').expect(404);
    expect(response.headers['content-type']).toMatch(/application\/problem\+json/);
    expect(response.body).toEqual(
      expect.objectContaining({
        status: 404,
        code: 'RESOURCE.NOT_FOUND',
        errorClass: 'NOT_FOUND',
        retryable: false,
        fieldErrors: [],
      }),
    );
    expect(response.body.requestId).toBeDefined();
    expect(response.body.correlationId).toBeDefined();
    expect(response.body.traceId).toBeDefined();
    expect(JSON.stringify(response.body)).not.toMatch(/stack|SELECT |password/i);
  });

  it('returns validation fieldErrors for invalid mutation bodies', async () => {
    const response = await request(app.getHttpServer())
      .post('/api/v1/foundation-test')
      .set('Idempotency-Key', createUuidV7())
      .send({ quantity: 0, extra: true })
      .expect(400);

    expect(response.body.code).toBe('API.VALIDATION_ERROR');
    expect(response.body.fieldErrors.length).toBeGreaterThan(0);
  });

  it('replays the original mutation result for the same Idempotency-Key', async () => {
    const key = createUuidV7();
    const first = await request(app.getHttpServer())
      .post('/api/v1/foundation-test')
      .set('Idempotency-Key', key)
      .send({ quantity: 2 })
      .expect(201);
    const second = await request(app.getHttpServer())
      .post('/api/v1/foundation-test')
      .set('Idempotency-Key', key)
      .send({ quantity: 2 })
      .expect(201);

    expect(second.body.data.id).toBe(first.body.data.id);
  });

  it('rejects the same Idempotency-Key with a different fingerprint', async () => {
    const key = createUuidV7();
    await request(app.getHttpServer())
      .post('/api/v1/foundation-test')
      .set('Idempotency-Key', key)
      .send({ quantity: 2 })
      .expect(201);

    const conflict = await request(app.getHttpServer())
      .post('/api/v1/foundation-test')
      .set('Idempotency-Key', key)
      .send({ quantity: 3 })
      .expect(409);

    expect(conflict.body.code).toBe('API.IDEMPOTENCY_KEY_REUSED');
  });

  it('serializes concurrent duplicate mutations', async () => {
    const key = createUuidV7();
    const [first, second] = await Promise.all([
      request(app.getHttpServer())
        .post('/api/v1/foundation-test')
        .set('Idempotency-Key', key)
        .send({ quantity: 4 }),
      request(app.getHttpServer())
        .post('/api/v1/foundation-test')
        .set('Idempotency-Key', key)
        .send({ quantity: 4 }),
    ]);

    const statuses = [first.status, second.status].sort();
    expect(statuses[0]).toBeGreaterThanOrEqual(200);
    expect([200, 201, 202]).toContain(first.status);
    expect([200, 201, 202]).toContain(second.status);
    if (first.status < 300 && second.status < 300) {
      expect(first.body.data.id).toBe(second.body.data.id);
    }
  });
});

async function createApp() {
  const moduleRef = await Test.createTestingModule({
    imports: [FoundationTestModule],
  }).compile();
  const app = moduleRef.createNestApplication();
  configureHttpApp(app);
  await app.init();
  return app;
}
