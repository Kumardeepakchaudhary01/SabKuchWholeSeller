import { createHash } from 'node:crypto';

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
  OBJECT_STORAGE,
  type ObjectStoragePort,
} from '../../modules/document/domain/document.ports';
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
  requestId: 'req-m8',
  correlationId: 'corr-m8',
};

const pdf = Buffer.from('%PDF-1.4 m8-fixture');

describe('M8 secure uploads and Seller onboarding', () => {
  let app: Awaited<ReturnType<typeof createApp>>['app'];
  let admin: IdentityAdminService;
  let storage: ObjectStoragePort;
  let key: TestKeySet;

  beforeAll(async () => {
    loadLocalEnv();
    const dataSource = new DataSource(createTypeOrmOptions(process.env.DATABASE_MIGRATION_URL!));
    await dataSource.initialize();
    await dataSource.runMigrations({ transaction: 'all' });
    await dataSource.destroy();
    key = await createTestKeySet('m8-kid');
    const created = await createApp(key);
    app = created.app;
    admin = created.admin;
    storage = created.storage;
  });

  afterAll(async () => {
    if (app) {
      await app.close();
    }
  });

  it('lets a pending Seller upload, submit, and receive Admin review without operational Seller access', async () => {
    const seller = await seedMobile('SELLER', false);
    const other = await seedMobile('SELLER', false);
    const reviewer = await seedAdmin();

    await request(app.getHttpServer())
      .get('/api/v1/sellers/me')
      .set('Authorization', `Bearer ${seller.token}`)
      .expect(403);
    await request(app.getHttpServer())
      .patch('/api/v1/sellers/me')
      .set('Authorization', `Bearer ${seller.token}`)
      .set('Idempotency-Key', createUuidV7())
      .send({ displayName: 'Pending Seller', version: 1 })
      .expect(403);
    await request(app.getHttpServer())
      .post('/api/v1/session/active-role')
      .set('Authorization', `Bearer ${seller.token}`)
      .set('Idempotency-Key', createUuidV7())
      .send({ role: 'SELLER' })
      .expect(403);

    const checksum = createHash('sha256').update(pdf).digest('hex');
    const created = await request(app.getHttpServer())
      .post('/api/v1/uploads')
      .set('Authorization', `Bearer ${seller.token}`)
      .set('Idempotency-Key', createUuidV7())
      .send({
        documentType: 'GST_CERTIFICATE',
        originalFilename: 'gst-certificate.pdf',
        declaredMime: 'application/pdf',
        declaredSizeBytes: pdf.length,
        declaredChecksumSha256: checksum,
      })
      .expect(201);
    expect(created.body.data.uploadUrl).toBeDefined();
    expect(JSON.stringify(created.body)).not.toMatch(/localstack|AKIA|secret/i);

    await storage.putObject({
      bucket: 'quarantine',
      objectKey: created.body.data.objectKey,
      body: pdf,
      contentType: 'application/pdf',
    });

    const completed = await request(app.getHttpServer())
      .post(`/api/v1/uploads/${created.body.data.uploadId}/complete`)
      .set('Authorization', `Bearer ${seller.token}`)
      .set('Idempotency-Key', createUuidV7())
      .expect(201);
    expect(completed.body.data.scanState).toBe('CLEAN');
    expect(completed.body.data.evidenceState).toBe('ACTIVE');

    const replayComplete = await request(app.getHttpServer())
      .post(`/api/v1/uploads/${created.body.data.uploadId}/complete`)
      .set('Authorization', `Bearer ${seller.token}`)
      .set('Idempotency-Key', createUuidV7())
      .expect(201);
    expect(replayComplete.body.data.documentId).toBe(completed.body.data.documentId);
    expect(replayComplete.body.data.scanState).toBe('CLEAN');

    await request(app.getHttpServer())
      .get(`/api/v1/uploads/${created.body.data.uploadId}`)
      .set('Authorization', `Bearer ${other.token}`)
      .expect(404);

    const draft = await request(app.getHttpServer())
      .patch('/api/v1/sellers/me/onboarding')
      .set('Authorization', `Bearer ${seller.token}`)
      .set('Idempotency-Key', createUuidV7())
      .send({
        legalName: 'Fixture Wholesale Private Limited',
        tradeName: 'Fixture Mart',
        entityType: 'PRIVATE_LIMITED',
        contactName: 'Fixture Contact',
        gstin: '22AAAAA0000A1Z5',
        pan: 'ABCDE1234F',
        version: 1,
      })
      .expect(200);
    expect(draft.body.data.panMasked).toMatch(/\*+234F$/);
    expect(JSON.stringify(draft.body)).not.toContain('ABCDE1234F');

    await request(app.getHttpServer())
      .post('/api/v1/sellers/me/bank-change-requests')
      .set('Authorization', `Bearer ${seller.token}`)
      .set('Idempotency-Key', createUuidV7())
      .send({
        accountHolderName: 'Fixture Holder',
        bankName: 'Fixture Bank',
        accountNumber: '123456789012',
        ifsc: 'HDFC0001234',
      })
      .expect(201);

    const submitted = await request(app.getHttpServer())
      .post('/api/v1/sellers/me/onboarding/submit')
      .set('Authorization', `Bearer ${seller.token}`)
      .set('Idempotency-Key', createUuidV7())
      .send({ version: draft.body.data.version })
      .expect(201);
    expect(submitted.body.data.lifecycleState).toBe('SUBMITTED');

    const queue = await request(app.getHttpServer())
      .get('/api/v1/admin/sellers')
      .set('Authorization', `Bearer ${reviewer.token}`)
      .expect(200);
    expect(queue.body.data.items.length).toBeGreaterThan(0);

    const sellerId = submitted.body.data.sellerId;
    const detail = await request(app.getHttpServer())
      .get(`/api/v1/admin/sellers/${sellerId}`)
      .set('Authorization', `Bearer ${reviewer.token}`)
      .expect(200);
    expect(detail.body.data.panMasked).toBeDefined();
    expect(JSON.stringify(detail.body)).not.toContain('ABCDE1234F');
    expect(detail.body.data.beneficiary.accountSuffix).toBe('9012');

    const started = await request(app.getHttpServer())
      .post(`/api/v1/admin/sellers/${sellerId}/review/start`)
      .set('Authorization', `Bearer ${reviewer.token}`)
      .set('Idempotency-Key', createUuidV7())
      .send({ reasonCode: 'QUEUE_START', version: detail.body.data.version })
      .expect(201);

    const view = await request(app.getHttpServer())
      .post(`/api/v1/admin/documents/${completed.body.data.documentId}/view-url`)
      .set('Authorization', `Bearer ${reviewer.token}`)
      .set('Idempotency-Key', createUuidV7())
      .send({ sellerId })
      .expect(201);
    expect(view.body.data.expiresInSeconds).toBe(120);

    await request(app.getHttpServer())
      .post(`/api/v1/admin/sellers/${sellerId}/review/approve`)
      .set('Authorization', `Bearer ${seller.token}`)
      .set('Idempotency-Key', createUuidV7())
      .send({ reasonCode: 'OK', version: started.body.data.version })
      .expect(403);

    const approved = await request(app.getHttpServer())
      .post(`/api/v1/admin/sellers/${sellerId}/review/approve`)
      .set('Authorization', `Bearer ${reviewer.token}`)
      .set('Idempotency-Key', createUuidV7())
      .send({ reasonCode: 'EVIDENCE_REVIEWED', version: started.body.data.version })
      .expect(201);
    expect(approved.body.data.lifecycleState).toBe('APPROVED');

    await request(app.getHttpServer())
      .post('/api/v1/session/active-role')
      .set('Authorization', `Bearer ${seller.token}`)
      .set('Idempotency-Key', createUuidV7())
      .send({ role: 'SELLER' })
      .expect(200);
    await request(app.getHttpServer())
      .get('/api/v1/sellers/me')
      .set('Authorization', `Bearer ${seller.token}`)
      .expect(200);

    const audit = new Client({ connectionString: process.env.DATABASE_MIGRATION_URL });
    await audit.connect();
    try {
      const events = await audit.query<{ event_type: string }>(
        `SELECT event_type FROM audit.audit_event
         WHERE tenant_id = $1
         ORDER BY occurred_at`,
        [sellerId],
      );
      expect(events.rows.map((row) => row.event_type)).toEqual(
        expect.arrayContaining([
          'document.upload.session_created',
          'document.upload.completed',
          'document.scan.completed',
          'seller.onboarding.submitted',
          'compliance.decision.recorded',
        ]),
      );
      const outbox = await audit.query<{ event_type: string }>(
        `SELECT event_type FROM platform.outbox_event WHERE tenant_id = $1`,
        [sellerId],
      );
      expect(outbox.rows.map((row) => row.event_type)).toEqual(
        expect.arrayContaining(['upload.completed', 'seller.onboarding.submitted']),
      );
    } finally {
      await audit.end();
    }
  });

  it('rejects MIME spoofing, malware fixtures, unauthorized access and invalid transitions', async () => {
    const seller = await seedMobile('SELLER', false);
    const buyer = await seedMobile('BUYER');
    const reviewer = await seedAdmin();

    await request(app.getHttpServer())
      .post('/api/v1/uploads')
      .set('Authorization', `Bearer ${buyer.token}`)
      .set('Idempotency-Key', createUuidV7())
      .send({
        documentType: 'GST_CERTIFICATE',
        originalFilename: 'gst-certificate.pdf',
        declaredMime: 'application/pdf',
        declaredSizeBytes: pdf.length,
        declaredChecksumSha256: createHash('sha256').update(pdf).digest('hex'),
      })
      .expect(403);

    const spoof = Buffer.from('MZ executable');
    const spoofCreate = await request(app.getHttpServer())
      .post('/api/v1/uploads')
      .set('Authorization', `Bearer ${seller.token}`)
      .set('Idempotency-Key', createUuidV7())
      .send({
        documentType: 'PAN_CARD',
        originalFilename: 'pan.pdf',
        declaredMime: 'application/pdf',
        declaredSizeBytes: spoof.length,
        declaredChecksumSha256: createHash('sha256').update(spoof).digest('hex'),
      })
      .expect(201);
    await storage.putObject({
      bucket: 'quarantine',
      objectKey: spoofCreate.body.data.objectKey,
      body: spoof,
      contentType: 'application/pdf',
    });
    await request(app.getHttpServer())
      .post(`/api/v1/uploads/${spoofCreate.body.data.uploadId}/complete`)
      .set('Authorization', `Bearer ${seller.token}`)
      .set('Idempotency-Key', createUuidV7())
      .expect(400);

    const malware = Buffer.from('%PDF-1.4 MALWARE_FIXTURE');
    const malwareCreate = await request(app.getHttpServer())
      .post('/api/v1/uploads')
      .set('Authorization', `Bearer ${seller.token}`)
      .set('Idempotency-Key', createUuidV7())
      .send({
        documentType: 'PAN_CARD',
        originalFilename: 'pan.pdf',
        declaredMime: 'application/pdf',
        declaredSizeBytes: malware.length,
        declaredChecksumSha256: createHash('sha256').update(malware).digest('hex'),
      })
      .expect(201);
    await storage.putObject({
      bucket: 'quarantine',
      objectKey: malwareCreate.body.data.objectKey,
      body: malware,
      contentType: 'application/pdf',
    });
    const malwareComplete = await request(app.getHttpServer())
      .post(`/api/v1/uploads/${malwareCreate.body.data.uploadId}/complete`)
      .set('Authorization', `Bearer ${seller.token}`)
      .set('Idempotency-Key', createUuidV7())
      .expect(201);
    expect(malwareComplete.body.data.scanState).toBe('REJECTED');

    const sellerProfile = await request(app.getHttpServer())
      .get('/api/v1/sellers/me/onboarding')
      .set('Authorization', `Bearer ${seller.token}`)
      .expect(200);
    await request(app.getHttpServer())
      .post(`/api/v1/admin/documents/${malwareComplete.body.data.documentId}/view-url`)
      .set('Authorization', `Bearer ${reviewer.token}`)
      .set('Idempotency-Key', createUuidV7())
      .send({ sellerId: sellerProfile.body.data.sellerId })
      .expect(403);

    await request(app.getHttpServer())
      .post('/api/v1/sellers/me/onboarding/submit')
      .set('Authorization', `Bearer ${seller.token}`)
      .set('Idempotency-Key', createUuidV7())
      .send({ version: 1 })
      .expect(409);
  });

  it('rejects unsafe filenames, oversized declarations, idempotent replay and unscanned Admin view', async () => {
    const seller = await seedMobile('SELLER', false);
    const reviewer = await seedAdmin();
    const checksum = createHash('sha256').update(pdf).digest('hex');

    await request(app.getHttpServer())
      .post('/api/v1/uploads')
      .set('Authorization', `Bearer ${seller.token}`)
      .set('Idempotency-Key', createUuidV7())
      .send({
        documentType: 'GST_CERTIFICATE',
        originalFilename: '../secret.pdf',
        declaredMime: 'application/pdf',
        declaredSizeBytes: pdf.length,
        declaredChecksumSha256: checksum,
      })
      .expect(400);

    await request(app.getHttpServer())
      .post('/api/v1/uploads')
      .set('Authorization', `Bearer ${seller.token}`)
      .set('Idempotency-Key', createUuidV7())
      .send({
        documentType: 'GST_CERTIFICATE',
        originalFilename: 'gst-certificate.pdf',
        declaredMime: 'application/pdf',
        declaredSizeBytes: 10 * 1024 * 1024 + 1,
        declaredChecksumSha256: checksum,
      })
      .expect(400);

    const key = createUuidV7();
    const first = await request(app.getHttpServer())
      .post('/api/v1/uploads')
      .set('Authorization', `Bearer ${seller.token}`)
      .set('Idempotency-Key', key)
      .send({
        documentType: 'GST_CERTIFICATE',
        originalFilename: 'gst-certificate.pdf',
        declaredMime: 'application/pdf',
        declaredSizeBytes: pdf.length,
        declaredChecksumSha256: checksum,
      })
      .expect(201);
    const replay = await request(app.getHttpServer())
      .post('/api/v1/uploads')
      .set('Authorization', `Bearer ${seller.token}`)
      .set('Idempotency-Key', key)
      .send({
        documentType: 'GST_CERTIFICATE',
        originalFilename: 'gst-certificate.pdf',
        declaredMime: 'application/pdf',
        declaredSizeBytes: pdf.length,
        declaredChecksumSha256: checksum,
      })
      .expect(201);
    expect(replay.body.data.uploadId).toBe(first.body.data.uploadId);

    const scanFail = Buffer.from('%PDF-1.4 SCAN_FAIL_FIXTURE');
    const failedCreate = await request(app.getHttpServer())
      .post('/api/v1/uploads')
      .set('Authorization', `Bearer ${seller.token}`)
      .set('Idempotency-Key', createUuidV7())
      .send({
        documentType: 'PAN_CARD',
        originalFilename: 'pan.pdf',
        declaredMime: 'application/pdf',
        declaredSizeBytes: scanFail.length,
        declaredChecksumSha256: createHash('sha256').update(scanFail).digest('hex'),
      })
      .expect(201);
    await storage.putObject({
      bucket: 'quarantine',
      objectKey: failedCreate.body.data.objectKey,
      body: scanFail,
      contentType: 'application/pdf',
    });
    const failedComplete = await request(app.getHttpServer())
      .post(`/api/v1/uploads/${failedCreate.body.data.uploadId}/complete`)
      .set('Authorization', `Bearer ${seller.token}`)
      .set('Idempotency-Key', createUuidV7())
      .expect(201);
    expect(failedComplete.body.data.scanState).toBe('FAILED');
    expect(failedComplete.body.data.storageState).toBe('REJECTED');

    const failedOnboarding = await request(app.getHttpServer())
      .get('/api/v1/sellers/me/onboarding')
      .set('Authorization', `Bearer ${seller.token}`)
      .expect(200);
    await request(app.getHttpServer())
      .post(`/api/v1/admin/documents/${failedComplete.body.data.documentId}/view-url`)
      .set('Authorization', `Bearer ${reviewer.token}`)
      .set('Idempotency-Key', createUuidV7())
      .send({ sellerId: failedOnboarding.body.data.sellerId })
      .expect(403);

    const expired = await request(app.getHttpServer())
      .post('/api/v1/uploads')
      .set('Authorization', `Bearer ${seller.token}`)
      .set('Idempotency-Key', createUuidV7())
      .send({
        documentType: 'GST_CERTIFICATE',
        originalFilename: 'gst-certificate.pdf',
        declaredMime: 'application/pdf',
        declaredSizeBytes: pdf.length,
        declaredChecksumSha256: checksum,
      })
      .expect(201);
    const api = new Client({ connectionString: process.env.DATABASE_URL });
    await api.connect();
    try {
      await api.query('BEGIN');
      await api.query(`SELECT set_config('app.user_id', $1, true)`, [seller.user.userId]);
      const updated = await api.query(
        `UPDATE document.upload_session SET expires_at = now() - interval '1 minute' WHERE upload_id = $1`,
        [expired.body.data.uploadId],
      );
      expect(updated.rowCount).toBe(1);
      await api.query('COMMIT');
    } finally {
      await api.end();
    }
    await storage.putObject({
      bucket: 'quarantine',
      objectKey: expired.body.data.objectKey,
      body: pdf,
      contentType: 'application/pdf',
    });
    await request(app.getHttpServer())
      .post(`/api/v1/uploads/${expired.body.data.uploadId}/complete`)
      .set('Authorization', `Bearer ${seller.token}`)
      .set('Idempotency-Key', createUuidV7())
      .expect(409);
  });

  it('replaces malware-rejected and scanner-failed documents without deleting history', async () => {
    const seller = await seedMobile('SELLER', false);
    const reviewer = await seedAdmin();

    const malware = await uploadAndComplete(seller.token, {
      documentType: 'GST_CERTIFICATE',
      filename: 'gst-certificate.pdf',
      body: Buffer.from('%PDF-1.4 MALWARE_FIXTURE'),
    });
    expect(malware.complete.scanState).toBe('REJECTED');
    expect(malware.complete.evidenceState).toBe('INACTIVE');

    await request(app.getHttpServer())
      .post('/api/v1/uploads')
      .set('Authorization', `Bearer ${seller.token}`)
      .set('Idempotency-Key', createUuidV7())
      .send(uploadBody('GST_CERTIFICATE', 'gst-certificate.pdf', pdf))
      .expect(409);

    const gstReplacement = await uploadAndComplete(seller.token, {
      documentType: 'GST_CERTIFICATE',
      filename: 'gst-certificate.pdf',
      body: pdf,
      replacesDocumentId: malware.complete.documentId,
    });
    expect(gstReplacement.complete.scanState).toBe('CLEAN');
    expect(gstReplacement.complete.evidenceState).toBe('ACTIVE');
    expect(gstReplacement.complete.replacesDocumentId).toBe(malware.complete.documentId);

    const scanFail = await uploadAndComplete(seller.token, {
      documentType: 'PAN_CARD',
      filename: 'pan.pdf',
      body: Buffer.from('%PDF-1.4 SCAN_FAIL_FIXTURE'),
    });
    expect(scanFail.complete.scanState).toBe('FAILED');
    expect(scanFail.complete.evidenceState).toBe('INACTIVE');

    const failedReplacement = await uploadAndComplete(seller.token, {
      documentType: 'PAN_CARD',
      filename: 'pan.pdf',
      body: Buffer.from('%PDF-1.4 SCAN_FAIL_FIXTURE replacement'),
      replacesDocumentId: scanFail.complete.documentId,
    });
    expect(failedReplacement.complete.scanState).toBe('FAILED');
    expect(failedReplacement.complete.evidenceState).toBe('INACTIVE');

    const panReplacement = await uploadAndComplete(seller.token, {
      documentType: 'PAN_CARD',
      filename: 'pan.pdf',
      body: pdf,
      replacesDocumentId: scanFail.complete.documentId,
    });
    expect(panReplacement.complete.scanState).toBe('CLEAN');
    expect(panReplacement.complete.evidenceState).toBe('ACTIVE');

    const onboarding = await request(app.getHttpServer())
      .get('/api/v1/sellers/me/onboarding')
      .set('Authorization', `Bearer ${seller.token}`)
      .expect(200);
    const sellerId = onboarding.body.data.sellerId as string;
    const historical = onboarding.body.data.documents as Array<{
      documentId: string;
      scanState: string;
      evidenceState: string;
      supersededByDocumentId: string | null;
    }>;
    expect(historical).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          documentId: malware.complete.documentId,
          scanState: 'REJECTED',
          evidenceState: 'SUPERSEDED',
          supersededByDocumentId: gstReplacement.complete.documentId,
        }),
        expect.objectContaining({
          documentId: scanFail.complete.documentId,
          scanState: 'FAILED',
          evidenceState: 'SUPERSEDED',
          supersededByDocumentId: panReplacement.complete.documentId,
        }),
      ]),
    );

    await request(app.getHttpServer())
      .post(`/api/v1/admin/documents/${malware.complete.documentId}/view-url`)
      .set('Authorization', `Bearer ${reviewer.token}`)
      .set('Idempotency-Key', createUuidV7())
      .send({ sellerId })
      .expect(403);
    await request(app.getHttpServer())
      .post(`/api/v1/admin/documents/${scanFail.complete.documentId}/view-url`)
      .set('Authorization', `Bearer ${reviewer.token}`)
      .set('Idempotency-Key', createUuidV7())
      .send({ sellerId })
      .expect(403);

    const api = new Client({ connectionString: process.env.DATABASE_URL });
    await api.connect();
    try {
      await api.query('BEGIN');
      await api.query(`SELECT set_config('app.user_id', $1, true)`, [seller.user.userId]);
      const original = await api.query<{
        scan_state: string;
        storage_state: string;
        evidence_state: string;
        quarantine_object_key: string;
        checksum_sha256: string;
        superseded_by_document_id: string;
      }>(
        `SELECT scan_state, storage_state, evidence_state, quarantine_object_key, checksum_sha256, superseded_by_document_id
         FROM document.document_object WHERE document_id = $1`,
        [malware.complete.documentId],
      );
      expect(original.rowCount).toBe(1);
      expect(original.rows[0]?.scan_state).toBe('REJECTED');
      expect(original.rows[0]?.storage_state).toBe('REJECTED');
      expect(original.rows[0]?.evidence_state).toBe('SUPERSEDED');
      expect(original.rows[0]?.quarantine_object_key).toBe(malware.created.objectKey);
      expect(original.rows[0]?.checksum_sha256).toBe(
        createHash('sha256').update(Buffer.from('%PDF-1.4 MALWARE_FIXTURE')).digest('hex'),
      );
      expect(original.rows[0]?.superseded_by_document_id).toBe(gstReplacement.complete.documentId);
      await api.query('ROLLBACK');
    } finally {
      await api.end();
    }

    const storedOriginal = await storage.getObject('quarantine', malware.created.objectKey);
    expect(storedOriginal?.body.toString('utf8')).toContain('MALWARE_FIXTURE');

    await request(app.getHttpServer())
      .post('/api/v1/sellers/me/onboarding/submit')
      .set('Authorization', `Bearer ${seller.token}`)
      .set('Idempotency-Key', createUuidV7())
      .send({ version: 1 })
      .expect(409);

    const draft = await request(app.getHttpServer())
      .patch('/api/v1/sellers/me/onboarding')
      .set('Authorization', `Bearer ${seller.token}`)
      .set('Idempotency-Key', createUuidV7())
      .send({ tradeName: 'Replacement Mart', version: 1 })
      .expect(200);

    const submitted = await request(app.getHttpServer())
      .post('/api/v1/sellers/me/onboarding/submit')
      .set('Authorization', `Bearer ${seller.token}`)
      .set('Idempotency-Key', createUuidV7())
      .send({ version: draft.body.data.version })
      .expect(201);
    expect(submitted.body.data.lifecycleState).toBe('SUBMITTED');

    const detail = await request(app.getHttpServer())
      .get(`/api/v1/admin/sellers/${sellerId}`)
      .set('Authorization', `Bearer ${reviewer.token}`)
      .expect(200);
    const reviewIds = (detail.body.data.documents as Array<{ documentId: string }>).map(
      (document) => document.documentId,
    );
    expect(reviewIds).toEqual(
      expect.arrayContaining([
        gstReplacement.complete.documentId,
        panReplacement.complete.documentId,
      ]),
    );
    expect(reviewIds).not.toContain(malware.complete.documentId);
    expect(reviewIds).not.toContain(scanFail.complete.documentId);

    const audit = new Client({ connectionString: process.env.DATABASE_MIGRATION_URL });
    await audit.connect();
    try {
      const events = await audit.query<{ event_type: string }>(
        `SELECT event_type FROM audit.audit_event WHERE tenant_id = $1`,
        [sellerId],
      );
      expect(events.rows.map((row) => row.event_type)).toEqual(
        expect.arrayContaining([
          'document.evidence.superseded',
          'document.evidence.activated',
          'seller.onboarding.submitted',
        ]),
      );
      const outbox = await audit.query<{ event_type: string }>(
        `SELECT event_type FROM platform.outbox_event WHERE tenant_id = $1`,
        [sellerId],
      );
      expect(outbox.rows.map((row) => row.event_type)).toEqual(
        expect.arrayContaining(['document.superseded', 'upload.completed']),
      );
    } finally {
      await audit.end();
    }
  });

  it('rejects submit without a CLEAN replacement and keeps failed evidence inaccessible', async () => {
    const seller = await seedMobile('SELLER', false);
    const failed = await uploadAndComplete(seller.token, {
      documentType: 'GST_CERTIFICATE',
      filename: 'gst-certificate.pdf',
      body: Buffer.from('%PDF-1.4 MALWARE_FIXTURE'),
    });
    const draft = await request(app.getHttpServer())
      .patch('/api/v1/sellers/me/onboarding')
      .set('Authorization', `Bearer ${seller.token}`)
      .set('Idempotency-Key', createUuidV7())
      .send({ tradeName: 'Blocked Mart', version: 1 })
      .expect(200);
    await request(app.getHttpServer())
      .post('/api/v1/sellers/me/onboarding/submit')
      .set('Authorization', `Bearer ${seller.token}`)
      .set('Idempotency-Key', createUuidV7())
      .send({ version: draft.body.data.version })
      .expect(409);
    expect(failed.complete.evidenceState).toBe('INACTIVE');
  });

  it('keeps replacement requests idempotent, Seller-scoped and concurrency-safe', async () => {
    const seller = await seedMobile('SELLER', false);
    const other = await seedMobile('SELLER', false);
    const failed = await uploadAndComplete(seller.token, {
      documentType: 'ADDRESS_PROOF',
      filename: 'address.pdf',
      body: Buffer.from('%PDF-1.4 MALWARE_FIXTURE'),
    });

    await request(app.getHttpServer())
      .post('/api/v1/uploads')
      .set('Authorization', `Bearer ${other.token}`)
      .set('Idempotency-Key', createUuidV7())
      .send({
        ...uploadBody('ADDRESS_PROOF', 'address.pdf', pdf),
        replacesDocumentId: failed.complete.documentId,
      })
      .expect(404);

    await request(app.getHttpServer())
      .post('/api/v1/uploads')
      .set('Authorization', `Bearer ${seller.token}`)
      .set('Idempotency-Key', createUuidV7())
      .send({
        ...uploadBody('PAN_CARD', 'pan.pdf', pdf),
        replacesDocumentId: failed.complete.documentId,
      })
      .expect(409);

    const key = createUuidV7();
    const first = await request(app.getHttpServer())
      .post('/api/v1/uploads')
      .set('Authorization', `Bearer ${seller.token}`)
      .set('Idempotency-Key', key)
      .send({
        ...uploadBody('ADDRESS_PROOF', 'address.pdf', pdf),
        replacesDocumentId: failed.complete.documentId,
      })
      .expect(201);
    const replay = await request(app.getHttpServer())
      .post('/api/v1/uploads')
      .set('Authorization', `Bearer ${seller.token}`)
      .set('Idempotency-Key', key)
      .send({
        ...uploadBody('ADDRESS_PROOF', 'address.pdf', pdf),
        replacesDocumentId: failed.complete.documentId,
      })
      .expect(201);
    expect(replay.body.data.uploadId).toBe(first.body.data.uploadId);

    const second = await request(app.getHttpServer())
      .post('/api/v1/uploads')
      .set('Authorization', `Bearer ${seller.token}`)
      .set('Idempotency-Key', createUuidV7())
      .send({
        ...uploadBody('ADDRESS_PROOF', 'address.pdf', pdf),
        replacesDocumentId: failed.complete.documentId,
      })
      .expect(201);

    await storage.putObject({
      bucket: 'quarantine',
      objectKey: first.body.data.objectKey,
      body: pdf,
      contentType: 'application/pdf',
    });
    await storage.putObject({
      bucket: 'quarantine',
      objectKey: second.body.data.objectKey,
      body: pdf,
      contentType: 'application/pdf',
    });

    const [left, right] = await Promise.all([
      request(app.getHttpServer())
        .post(`/api/v1/uploads/${first.body.data.uploadId}/complete`)
        .set('Authorization', `Bearer ${seller.token}`)
        .set('Idempotency-Key', createUuidV7()),
      request(app.getHttpServer())
        .post(`/api/v1/uploads/${second.body.data.uploadId}/complete`)
        .set('Authorization', `Bearer ${seller.token}`)
        .set('Idempotency-Key', createUuidV7()),
    ]);
    const statuses = [left.status, right.status].sort();
    expect(statuses).toEqual([201, 409]);
    const winner = left.status === 201 ? left : right;
    expect(winner.body.data.evidenceState).toBe('ACTIVE');

    const onboarding = await request(app.getHttpServer())
      .get('/api/v1/sellers/me/onboarding')
      .set('Authorization', `Bearer ${seller.token}`)
      .expect(200);
    const active = (
      onboarding.body.data.documents as Array<{ documentType: string; evidenceState: string }>
    ).filter(
      (document) =>
        document.documentType === 'ADDRESS_PROOF' && document.evidenceState === 'ACTIVE',
    );
    expect(active).toHaveLength(1);

    const completeReplay = await request(app.getHttpServer())
      .post(`/api/v1/uploads/${winner.body.data.uploadId}/complete`)
      .set('Authorization', `Bearer ${seller.token}`)
      .set('Idempotency-Key', createUuidV7())
      .expect(201);
    expect(completeReplay.body.data.documentId).toBe(winner.body.data.documentId);
    expect(completeReplay.body.data.evidenceState).toBe('ACTIVE');
  });

  it('blocks an approved Seller, removes operational access, and keeps history without unblocking', async () => {
    const seller = await seedMobile('SELLER', false);
    const other = await seedMobile('SELLER', false);
    const reviewer = await seedAdmin();
    const uploaded = await uploadAndComplete(seller.token, {
      documentType: 'GST_CERTIFICATE',
      filename: 'gst-certificate.pdf',
      body: pdf,
    });
    const draft = await request(app.getHttpServer())
      .patch('/api/v1/sellers/me/onboarding')
      .set('Authorization', `Bearer ${seller.token}`)
      .set('Idempotency-Key', createUuidV7())
      .send({ tradeName: 'Blocked Later Mart', version: 1 })
      .expect(200);
    const submitted = await request(app.getHttpServer())
      .post('/api/v1/sellers/me/onboarding/submit')
      .set('Authorization', `Bearer ${seller.token}`)
      .set('Idempotency-Key', createUuidV7())
      .send({ version: draft.body.data.version })
      .expect(201);
    const sellerId = submitted.body.data.sellerId as string;
    const detail = await request(app.getHttpServer())
      .get(`/api/v1/admin/sellers/${sellerId}`)
      .set('Authorization', `Bearer ${reviewer.token}`)
      .expect(200);
    const started = await request(app.getHttpServer())
      .post(`/api/v1/admin/sellers/${sellerId}/review/start`)
      .set('Authorization', `Bearer ${reviewer.token}`)
      .set('Idempotency-Key', createUuidV7())
      .send({ reasonCode: 'QUEUE_START', version: detail.body.data.version })
      .expect(201);
    const approved = await request(app.getHttpServer())
      .post(`/api/v1/admin/sellers/${sellerId}/review/approve`)
      .set('Authorization', `Bearer ${reviewer.token}`)
      .set('Idempotency-Key', createUuidV7())
      .send({ reasonCode: 'EVIDENCE_REVIEWED', version: started.body.data.version })
      .expect(201);
    expect(approved.body.data.lifecycleState).toBe('APPROVED');

    await request(app.getHttpServer())
      .post('/api/v1/session/active-role')
      .set('Authorization', `Bearer ${seller.token}`)
      .set('Idempotency-Key', createUuidV7())
      .send({ role: 'SELLER' })
      .expect(200);
    const operational = await request(app.getHttpServer())
      .get('/api/v1/sellers/me')
      .set('Authorization', `Bearer ${seller.token}`)
      .expect(200);
    expect(operational.body.data.lifecycleState).toBe('APPROVED');
    expect(operational.body.data.sellerAccessApproved).toBe(true);

    const blocked = await request(app.getHttpServer())
      .post(`/api/v1/admin/sellers/${sellerId}/block`)
      .set('Authorization', `Bearer ${reviewer.token}`)
      .set('Idempotency-Key', createUuidV7())
      .send({ reasonCode: 'POLICY_BLOCK', version: approved.body.data.version })
      .expect(201);
    expect(blocked.body.data.lifecycleState).toBe('BLOCKED');

    const me = await request(app.getHttpServer())
      .get('/api/v1/me')
      .set('Authorization', `Bearer ${seller.token}`)
      .expect(200);
    expect(me.body.data.sellerLifecycleState).toBe('BLOCKED');
    expect(me.body.data.sellerOperationalAccess).toBe(false);
    expect(me.body.data.availableRoles).not.toContain('SELLER');
    expect(me.body.data.activeRole).not.toBe('SELLER');

    const status = await request(app.getHttpServer())
      .get('/api/v1/sellers/me/onboarding')
      .set('Authorization', `Bearer ${seller.token}`)
      .expect(200);
    expect(status.body.data.lifecycleState).toBe('BLOCKED');

    await request(app.getHttpServer())
      .get('/api/v1/sellers/me')
      .set('Authorization', `Bearer ${seller.token}`)
      .expect(403);
    await request(app.getHttpServer())
      .patch('/api/v1/sellers/me')
      .set('Authorization', `Bearer ${seller.token}`)
      .set('Idempotency-Key', createUuidV7())
      .send({ displayName: 'Should Fail', version: operational.body.data.version })
      .expect(403);
    await request(app.getHttpServer())
      .post('/api/v1/session/active-role')
      .set('Authorization', `Bearer ${seller.token}`)
      .set('Idempotency-Key', createUuidV7())
      .send({ role: 'SELLER' })
      .expect(403);
    await request(app.getHttpServer())
      .post('/api/v1/uploads')
      .set('Authorization', `Bearer ${seller.token}`)
      .set('Idempotency-Key', createUuidV7())
      .send(uploadBody('PAN_CARD', 'pan.pdf', pdf))
      .expect(403);
    await request(app.getHttpServer())
      .post(`/api/v1/admin/sellers/${sellerId}/unblock`)
      .set('Authorization', `Bearer ${reviewer.token}`)
      .set('Idempotency-Key', createUuidV7())
      .send({ reasonCode: 'RESTORE', version: blocked.body.data.version })
      .expect(404);
    await request(app.getHttpServer())
      .post(`/api/v1/admin/sellers/${sellerId}/review/approve`)
      .set('Authorization', `Bearer ${reviewer.token}`)
      .set('Idempotency-Key', createUuidV7())
      .send({ reasonCode: 'RESTORE', version: blocked.body.data.version })
      .expect(409);

    const adminDetail = await request(app.getHttpServer())
      .get(`/api/v1/admin/sellers/${sellerId}`)
      .set('Authorization', `Bearer ${reviewer.token}`)
      .expect(200);
    expect(adminDetail.body.data.lifecycleState).toBe('BLOCKED');

    await request(app.getHttpServer())
      .get('/api/v1/sellers/me/onboarding')
      .set('Authorization', `Bearer ${other.token}`)
      .expect(200)
      .expect((response) => {
        expect(response.body.data.sellerId).not.toBe(sellerId);
      });

    const api = new Client({ connectionString: process.env.DATABASE_URL });
    await api.connect();
    try {
      await api.query('BEGIN');
      await api.query(`SELECT set_config('app.user_id', $1, true)`, [seller.user.userId]);
      await api.query(`SELECT set_config('app.seller_id', $1, true)`, [sellerId]);
      const profile = await api.query<{ lifecycle_state: string }>(
        `SELECT lifecycle_state FROM seller.seller_profile WHERE seller_id = $1`,
        [sellerId],
      );
      expect(profile.rows[0]?.lifecycle_state).toBe('BLOCKED');
      const history = await api.query<{ new_state: string; reason_code: string }>(
        `SELECT new_state, reason_code FROM seller.seller_status_history
         WHERE seller_id = $1 ORDER BY occurred_at`,
        [sellerId],
      );
      expect(history.rows.map((row) => row.new_state)).toEqual(
        expect.arrayContaining(['APPROVED', 'BLOCKED']),
      );
      expect(history.rows.some((row) => row.reason_code === 'POLICY_BLOCK')).toBe(true);
      const documents = await api.query<{ document_id: string }>(
        `SELECT document_id FROM document.document_object WHERE seller_id = $1`,
        [sellerId],
      );
      expect(documents.rows.map((row) => row.document_id)).toContain(uploaded.complete.documentId);
      await api.query('ROLLBACK');
    } finally {
      await api.end();
    }

    const audit = new Client({ connectionString: process.env.DATABASE_MIGRATION_URL });
    await audit.connect();
    try {
      const grant = await audit.query<{ seller_access_status: string }>(
        `SELECT seller_access_status FROM identity.role_grant
         WHERE user_id = $1 AND role_code = 'SELLER' AND status = 'ACTIVE'`,
        [seller.user.userId],
      );
      expect(grant.rows[0]?.seller_access_status).toBe('APPROVED');
      const events = await audit.query<{ event_type: string }>(
        `SELECT event_type FROM audit.audit_event WHERE tenant_id = $1 OR target_id = $2`,
        [sellerId, seller.user.userId],
      );
      expect(events.rows.map((row) => row.event_type)).toEqual(
        expect.arrayContaining(['compliance.decision.recorded', 'identity.seller_role.cleared']),
      );
      const outbox = await audit.query<{ event_type: string }>(
        `SELECT event_type FROM platform.outbox_event WHERE tenant_id = $1`,
        [sellerId],
      );
      expect(outbox.rows.map((row) => row.event_type)).toEqual(
        expect.arrayContaining(['seller.status_changed', 'seller.blocked']),
      );
    } finally {
      await audit.end();
    }
  });

  it('enforces FORCE RLS so one Seller cannot read another Seller upload session', async () => {
    const sellerA = await seedMobile('SELLER', false);
    const sellerB = await seedMobile('SELLER', false);
    const checksum = createHash('sha256').update(pdf).digest('hex');
    const created = await request(app.getHttpServer())
      .post('/api/v1/uploads')
      .set('Authorization', `Bearer ${sellerA.token}`)
      .set('Idempotency-Key', createUuidV7())
      .send({
        documentType: 'GST_CERTIFICATE',
        originalFilename: 'gst-certificate.pdf',
        declaredMime: 'application/pdf',
        declaredSizeBytes: pdf.length,
        declaredChecksumSha256: checksum,
      })
      .expect(201);

    const api = new Client({ connectionString: process.env.DATABASE_URL });
    await api.connect();
    try {
      await api.query('BEGIN');
      await api.query(`SELECT set_config('app.user_id', $1, true)`, [sellerB.user.userId]);
      const hidden = await api.query(
        `SELECT upload_id FROM document.upload_session WHERE upload_id = $1`,
        [created.body.data.uploadId],
      );
      expect(hidden.rowCount).toBe(0);
      await api.query('ROLLBACK');

      await api.query('BEGIN');
      await api.query(`SELECT set_config('app.user_id', $1, true)`, [sellerA.user.userId]);
      const visible = await api.query(
        `SELECT upload_id FROM document.upload_session WHERE upload_id = $1`,
        [created.body.data.uploadId],
      );
      expect(visible.rowCount).toBe(1);
      await api.query('ROLLBACK');
    } finally {
      await api.end();
    }
  });

  function uploadBody(documentType: string, filename: string, body: Buffer) {
    return {
      documentType,
      originalFilename: filename,
      declaredMime: 'application/pdf',
      declaredSizeBytes: body.length,
      declaredChecksumSha256: createHash('sha256').update(body).digest('hex'),
    };
  }

  async function uploadAndComplete(
    token: string,
    input: {
      documentType: string;
      filename: string;
      body: Buffer;
      replacesDocumentId?: string;
    },
  ) {
    const created = await request(app.getHttpServer())
      .post('/api/v1/uploads')
      .set('Authorization', `Bearer ${token}`)
      .set('Idempotency-Key', createUuidV7())
      .send({
        ...uploadBody(input.documentType, input.filename, input.body),
        ...(input.replacesDocumentId ? { replacesDocumentId: input.replacesDocumentId } : {}),
      })
      .expect(201);
    await storage.putObject({
      bucket: 'quarantine',
      objectKey: created.body.data.objectKey,
      body: input.body,
      contentType: 'application/pdf',
    });
    const completed = await request(app.getHttpServer())
      .post(`/api/v1/uploads/${created.body.data.uploadId}/complete`)
      .set('Authorization', `Bearer ${token}`)
      .set('Idempotency-Key', createUuidV7())
      .expect(201);
    return { created: created.body.data, complete: completed.body.data };
  }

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
  return {
    app,
    admin: app.get(IdentityAdminService),
    storage: app.get<ObjectStoragePort>(OBJECT_STORAGE),
  };
}
