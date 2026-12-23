import { Injectable } from '@nestjs/common';
import { DataSource } from 'typeorm';

import type {
  AuditEventRecord,
  AuditEventRepository,
} from '../../../modules/platform/domain/platform.ports';
import { AuditEventEntity } from '../entities/audit-event.entity';
import { TypeOrmUnitOfWork } from '../typeorm-unit-of-work';

@Injectable()
export class TypeOrmAuditEventRepository implements AuditEventRepository {
  constructor(
    private readonly dataSource: DataSource,
    private readonly unitOfWork: TypeOrmUnitOfWork,
  ) {}

  async append(event: AuditEventRecord): Promise<void> {
    const manager = this.manager();
    await manager.query(`SELECT pg_advisory_xact_lock(hashtext('audit.audit_event'))`);
    await manager.save(
      manager.create(AuditEventEntity, {
        ...event,
        manifestId: null,
      }),
    );
  }

  async findLatestHash(): Promise<string | null> {
    const rows = (await this.manager().query(
      `
        SELECT event_hash
        FROM audit.audit_event
        ORDER BY occurred_at DESC, audit_event_id DESC
        LIMIT 1
      `,
    )) as Array<{ event_hash: string }>;
    return rows[0]?.event_hash ?? null;
  }

  private manager() {
    return this.unitOfWork.getQueryRunner()?.manager ?? this.dataSource.manager;
  }
}
