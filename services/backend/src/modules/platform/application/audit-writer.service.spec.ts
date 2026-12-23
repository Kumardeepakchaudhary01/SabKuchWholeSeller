import { AuditWriter } from './audit-writer.service';

describe('AuditWriter', () => {
  it('rejects sensitive metadata keys before persistence', async () => {
    const writer = new AuditWriter(
      {
        append: async () => undefined,
        findLatestHash: async () => null,
      },
      {
        isInTransaction: () => true,
        runInTransaction: async (work) => work(),
      },
    );

    await expect(
      writer.append({
        eventType: 'auth.otp.requested',
        actorId: 'system:test',
        actorRole: 'platform',
        action: 'otp.request',
        targetType: 'challenge',
        targetId: 'challenge-1',
        purposeCode: 'login',
        reasonCode: 'user_request',
        requestId: '01900000-0000-7000-8000-000000000001',
        correlationId: '01900000-0000-7000-8000-000000000001',
        outcome: 'SUCCESS',
        metadata: { otp: '123456' },
      }),
    ).rejects.toThrow(/sensitive payload/);
  });
});
