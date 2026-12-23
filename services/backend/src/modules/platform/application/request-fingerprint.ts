import { createHash } from 'node:crypto';

import { canonicalJson } from '@sabkuch/domain-kernel';

export function fingerprintRequest(input: {
  method: string;
  path: string;
  query: Record<string, unknown>;
  body: unknown;
}): string {
  return createHash('sha256')
    .update(
      canonicalJson({
        method: input.method.toUpperCase(),
        path: input.path,
        query: input.query,
        body: input.body ?? null,
      }),
    )
    .digest('hex');
}
