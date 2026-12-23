import { type CanActivate, type ExecutionContext, Injectable } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { Request } from 'express';

import { forbidden } from '../application/auth-exceptions';
import { PRINCIPAL_KEY, type RequestPrincipal } from '../domain/identity.types';
import { IS_PUBLIC_KEY, PERMISSIONS_KEY } from './auth.decorators';

@Injectable()
export class PermissionGuard implements CanActivate {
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
    const required = this.reflector.getAllAndOverride<string[]>(PERMISSIONS_KEY, [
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
    if (!principal) {
      throw forbidden();
    }
    const allowed = required.every((permission) => principal.permissions.includes(permission));
    if (!allowed) {
      throw forbidden();
    }
    if (
      required.some((permission) => permission.startsWith('admin.')) &&
      principal.identityKind !== 'ADMIN'
    ) {
      throw forbidden();
    }
    if (
      required.some((permission) => permission.startsWith('seller.')) &&
      !principal.sellerAccessApproved
    ) {
      throw forbidden();
    }
    return true;
  }
}
