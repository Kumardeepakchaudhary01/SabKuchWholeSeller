import { createParamDecorator, type ExecutionContext } from '@nestjs/common';
import type { Request } from 'express';

import { PRINCIPAL_KEY, type RequestPrincipal } from '../domain/identity.types';
import { unauthenticated } from '../application/auth-exceptions';

export const CurrentPrincipal = createParamDecorator(
  (_data: unknown, context: ExecutionContext): RequestPrincipal => {
    const request = context
      .switchToHttp()
      .getRequest<Request & { [PRINCIPAL_KEY]?: RequestPrincipal }>();
    const principal = request[PRINCIPAL_KEY];
    if (!principal) {
      throw unauthenticated();
    }
    return principal;
  },
);
