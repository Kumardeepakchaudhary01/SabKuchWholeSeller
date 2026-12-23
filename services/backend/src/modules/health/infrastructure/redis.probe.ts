import { Inject, Injectable } from '@nestjs/common';
import type Redis from 'ioredis';

import { REDIS_CLIENT } from '../../../infrastructure/redis/redis.tokens';
import type {
  DependencyProbe,
  DependencyProbeResult,
} from '../application/ports/dependency-probe.port';

@Injectable()
export class RedisProbe implements DependencyProbe {
  readonly name = 'redis';
  readonly critical = true;

  constructor(@Inject(REDIS_CLIENT) private readonly redis: Redis) {}

  async check(): Promise<DependencyProbeResult> {
    try {
      if (this.redis.status === 'wait') {
        await this.redis.connect();
      }
      const pong = await this.redis.ping();
      return {
        name: this.name,
        status: pong === 'PONG' ? 'up' : 'down',
        critical: this.critical,
      };
    } catch {
      return { name: this.name, status: 'down', critical: this.critical };
    }
  }
}
