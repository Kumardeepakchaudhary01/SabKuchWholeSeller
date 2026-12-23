import { Injectable } from '@nestjs/common';
import type { DomainEvent } from '@sabkuch/domain-kernel';

import type { EventPublisher } from '../../modules/platform/domain/event-publisher.port';

@Injectable()
export class LocalEventPublisher implements EventPublisher {
  readonly published: DomainEvent[] = [];
  failNext = false;

  async publish(event: DomainEvent): Promise<void> {
    if (this.failNext) {
      this.failNext = false;
      throw new Error('Local publisher unavailable');
    }
    this.published.push(event);
  }
}
