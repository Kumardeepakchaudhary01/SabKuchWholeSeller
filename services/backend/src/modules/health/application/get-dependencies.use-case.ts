import { Injectable } from '@nestjs/common';

import { GetReadinessUseCase, type ReadinessResult } from './get-readiness.use-case';

@Injectable()
export class GetDependenciesUseCase {
  constructor(private readonly readiness: GetReadinessUseCase) {}

  execute(): Promise<ReadinessResult> {
    return this.readiness.execute();
  }
}
