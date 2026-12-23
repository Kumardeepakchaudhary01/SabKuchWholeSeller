import { Injectable } from '@nestjs/common';
import { DataSource } from 'typeorm';

import type {
  FeatureFlagRecord,
  FeatureFlagRepository,
} from '../../../modules/platform/domain/platform.ports';
import { FeatureFlagEntity } from '../entities/feature-flag.entity';
import { TypeOrmUnitOfWork } from '../typeorm-unit-of-work';

@Injectable()
export class TypeOrmFeatureFlagRepository implements FeatureFlagRepository {
  constructor(
    private readonly dataSource: DataSource,
    private readonly unitOfWork: TypeOrmUnitOfWork,
  ) {}

  async findByKey(flagKey: string): Promise<FeatureFlagRecord | null> {
    const manager = this.unitOfWork.getQueryRunner()?.manager ?? this.dataSource.manager;
    const row = await manager.findOne(FeatureFlagEntity, { where: { flagKey } });
    if (!row) {
      return null;
    }
    return {
      flagId: row.flagId,
      flagKey: row.flagKey,
      enabled: row.enabled,
      version: row.version,
      owner: row.owner,
      reason: row.reason,
      approvalEvidenceRef: row.approvalEvidenceRef,
      effectiveAt: row.effectiveAt,
    };
  }

  async listAll(): Promise<FeatureFlagRecord[]> {
    const manager = this.unitOfWork.getQueryRunner()?.manager ?? this.dataSource.manager;
    const rows = await manager.find(FeatureFlagEntity, { order: { flagKey: 'ASC' } });
    return rows.map((row) => ({
      flagId: row.flagId,
      flagKey: row.flagKey,
      enabled: row.enabled,
      version: row.version,
      owner: row.owner,
      reason: row.reason,
      approvalEvidenceRef: row.approvalEvidenceRef,
      effectiveAt: row.effectiveAt,
    }));
  }
}
