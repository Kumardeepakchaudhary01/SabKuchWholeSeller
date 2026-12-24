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
    const operationalSeller = required.some((permission) =>
      isOperationalSellerPermission(permission),
    );
    if (operationalSeller && !principal.sellerOperationalAccess) {
      throw forbidden();
    }
    const onboardingSeller = required.some(
      (permission) =>
        permission.startsWith('seller.onboarding.') || permission.startsWith('seller.document.'),
    );
    if (onboardingSeller && !principal.sellerGrantActive) {
      throw forbidden();
    }
    if (
      onboardingSeller &&
      (principal.sellerLifecycleState === 'BLOCKED' ||
        principal.sellerLifecycleState === 'SUSPENDED') &&
      required.some((permission) => permission !== 'seller.onboarding.read')
    ) {
      throw forbidden();
    }
    return true;
  }
}

function isOperationalSellerPermission(permission: string): boolean {
  if (permission === 'seller.read') {
    return false;
  }
  if (permission.startsWith('seller.onboarding.') || permission.startsWith('seller.document.')) {
    return false;
  }
  return permission.startsWith('seller.');
}
