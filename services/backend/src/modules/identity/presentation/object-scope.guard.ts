import { type CanActivate, type ExecutionContext, Injectable } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { Request } from 'express';

import { forbidden } from '../application/auth-exceptions';
import { PRINCIPAL_KEY, type RequestPrincipal } from '../domain/identity.types';
import { IS_PUBLIC_KEY, OBJECT_SCOPE_KEY, type ObjectScopeMetadata } from './auth.decorators';

@Injectable()
export class ObjectScopeGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    if (
      this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
        context.getHandler(),
        context.getClass(),
      ])
    ) {
      return true;
    }
    const scope = this.reflector.getAllAndOverride<ObjectScopeMetadata>(OBJECT_SCOPE_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (!scope) {
      return true;
    }
    const request = context
      .switchToHttp()
      .getRequest<
        Request & { [PRINCIPAL_KEY]?: RequestPrincipal; params: Record<string, string> }
      >();
    const principal = request[PRINCIPAL_KEY];
    const resourceOwnerId = request.params[scope.param];
    if (!principal || !resourceOwnerId || resourceOwnerId !== principal.userId) {
      throw forbidden();
    }
    return true;
  }
}
