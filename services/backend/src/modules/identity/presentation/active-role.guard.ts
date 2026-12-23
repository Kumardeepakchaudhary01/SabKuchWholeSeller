import { type CanActivate, type ExecutionContext, Injectable } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { Request } from 'express';

import { roleNotGranted } from '../application/auth-exceptions';
import { PRINCIPAL_KEY, type RequestPrincipal, type RoleCode } from '../domain/identity.types';
import { ACTIVE_ROLE_KEY, IS_PUBLIC_KEY } from './auth.decorators';

@Injectable()
export class ActiveRoleGuard implements CanActivate {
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
    const required = this.reflector.getAllAndOverride<RoleCode[]>(ACTIVE_ROLE_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (!required || required.length === 0) {
      return true;
    }
    const request = context
      .switchToHttp()
      .getRequest<Request & { [PRINCIPAL_KEY]?: RequestPrincipal }>();
    const principal = request[PRINCIPAL_KEY];
    if (!principal?.activeRole || !required.includes(principal.activeRole)) {
      throw roleNotGranted();
    }
    if (!principal.availableRoles.includes(principal.activeRole)) {
      throw roleNotGranted();
    }
    return true;
  }
}
