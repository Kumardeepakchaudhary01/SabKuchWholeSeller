import { type CanActivate, type ExecutionContext, Injectable } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { Request } from 'express';

import { forbidden } from '../application/auth-exceptions';
import { PRINCIPAL_KEY, type RequestPrincipal } from '../domain/identity.types';
import { ADMIN_ONLY_KEY, IS_PUBLIC_KEY } from './auth.decorators';

@Injectable()
export class AdminIdentityGuard implements CanActivate {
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
    const adminOnly = this.reflector.getAllAndOverride<boolean>(ADMIN_ONLY_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (!adminOnly) {
      return true;
    }
    const request = context
      .switchToHttp()
      .getRequest<Request & { [PRINCIPAL_KEY]?: RequestPrincipal }>();
    const principal = request[PRINCIPAL_KEY];
    if (
      !principal ||
      principal.identityKind !== 'ADMIN' ||
      !principal.availableRoles.includes('ADMIN')
    ) {
      throw forbidden();
    }
    return true;
  }
}
