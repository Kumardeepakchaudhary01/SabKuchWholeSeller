import { createUuidV7 } from './ids';
import { createDomainEvent, hashPayload } from './events';

describe('createDomainEvent', () => {
  it('builds the canonical flat envelope and stable payload hash', () => {
    const aggregateId = createUuidV7();
    const event = createDomainEvent({
      eventType: 'platform.feature_flag.changed',
      schemaVersion: 1,
      occurredAt: new Date('2026-12-23T10:00:00.000Z'),
      recordedAt: new Date('2026-12-23T10:00:01.000Z'),
      aggregateType: 'FeatureFlag',
      aggregateId,
      aggregateVersion: 1,
      correlationId: createUuidV7(),
      actorRef: 'system:migration',
      producer: 'platform',
      payload: { flagKey: 'COMMERCE_LIVE_ENABLED', enabled: false },
    });

    expect(event.eventId).toHaveLength(36);
    expect(event.payloadHash).toBe(
      hashPayload({ enabled: false, flagKey: 'COMMERCE_LIVE_ENABLED' }),
    );
    expect(event.tenantId).toBeNull();
    expect(event.causationId).toBeNull();
  });
});
