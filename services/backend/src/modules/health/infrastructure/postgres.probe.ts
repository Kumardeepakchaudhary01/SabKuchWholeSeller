import { Injectable } from '@nestjs/common';
import { DataSource } from 'typeorm';

import type {
  DependencyProbe,
  DependencyProbeResult,
} from '../application/ports/dependency-probe.port';

@Injectable()
export class PostgresProbe implements DependencyProbe {
  readonly name = 'postgres';
  readonly critical = true;

  constructor(private readonly dataSource: DataSource) {}

  async check(): Promise<DependencyProbeResult> {
    try {
      await this.dataSource.query('SELECT 1');
      return { name: this.name, status: 'up', critical: this.critical };
    } catch {
      return { name: this.name, status: 'down', critical: this.critical };
    }
  }
}
