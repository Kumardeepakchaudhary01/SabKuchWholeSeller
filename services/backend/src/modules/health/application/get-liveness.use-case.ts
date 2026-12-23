import { Injectable } from '@nestjs/common';

export interface LivenessResult {
  status: 'ok';
}

@Injectable()
export class GetLivenessUseCase {
  execute(): LivenessResult {
    return { status: 'ok' };
  }
}
