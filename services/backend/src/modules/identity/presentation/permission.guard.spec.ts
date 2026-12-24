import { type ExecutionContext } from '@nestjs/common';
import { Reflector } from '@nestjs/core';

import type { RequestPrincipal } from '../domain/identity.types';
import { PermissionGuard } from './permission.guard';

function principal(overrides: Partial<RequestPrincipal> = {}): RequestPrincipal {
  return {
    userId: '01900000-0000-7000-8000-00000000sel1',
    cognitoSub: 'sub',
    identityKind: 'MOBILE',
    status: 'ACTIVE',
    sessionId: '01900000-0000-7000-8000-00000000ses1',
    availableRoles: [],
    activeRole: null,
    roleVersion: 1,
    permissions: ['seller.onboarding.read', 'seller.document.upload'],
    sellerAccessApproved: false,
    sellerGrantActive: true,
    sellerLifecycleState: 'DRAFT',
    sellerOperationalAccess: false,
    createdAt: new Date(),
    lastAuthenticatedAt: new Date(),
    ...overrides,
  };
}

function contextFor(user: RequestPrincipal | undefined): ExecutionContext {
  return {
    getHandler: () => ({}),
    getClass: () => ({}),
    switchToHttp: () => ({
      getRequest: () => ({ sabkuchPrincipal: user }),
    }),
  } as unknown as ExecutionContext;
}

describe('PermissionGuard M8 onboarding exception', () => {
  it('allows a pending Seller grant to use onboarding and document permissions', () => {
    const reflector = {
      getAllAndOverride: jest.fn((key: string) => {
        if (key === 'sabkuchIsPublic') {
          return false;
        }
        return ['seller.onboarding.read'];
      }),
    } as unknown as Reflector;
    const guard = new PermissionGuard(reflector);
    expect(guard.canActivate(contextFor(principal()))).toBe(true);
  });

  it('keeps operational Seller permissions fail-closed until the grant is approved', () => {
    const reflector = {
      getAllAndOverride: jest.fn((key: string) => {
        if (key === 'sabkuchIsPublic') {
          return false;
        }
        return ['seller.profile.read'];
      }),
    } as unknown as Reflector;
    const guard = new PermissionGuard(reflector);
    expect(() =>
      guard.canActivate(
        contextFor(
          principal({
            permissions: ['seller.profile.read'],
            sellerAccessApproved: false,
            sellerGrantActive: true,
            sellerLifecycleState: 'DRAFT',
            sellerOperationalAccess: false,
          }),
        ),
      ),
    ).toThrow(/not permitted/);
  });

  it('does not treat Admin seller.read as an operational Seller permission', () => {
    const reflector = {
      getAllAndOverride: jest.fn((key: string) => {
        if (key === 'sabkuchIsPublic') {
          return false;
        }
        return ['seller.read'];
      }),
    } as unknown as Reflector;
    const guard = new PermissionGuard(reflector);
    expect(
      guard.canActivate(
        contextFor(
          principal({
            identityKind: 'ADMIN',
            permissions: ['seller.read'],
            sellerAccessApproved: false,
            sellerGrantActive: false,
            sellerLifecycleState: null,
            sellerOperationalAccess: false,
          }),
        ),
      ),
    ).toBe(true);
  });

  it('denies operational Seller permissions when the grant is approved but lifecycle is BLOCKED', () => {
    const reflector = {
      getAllAndOverride: jest.fn((key: string) => {
        if (key === 'sabkuchIsPublic') {
          return false;
        }
        return ['seller.product.update'];
      }),
    } as unknown as Reflector;
    const guard = new PermissionGuard(reflector);
    expect(() =>
      guard.canActivate(
        contextFor(
          principal({
            permissions: ['seller.product.update'],
            sellerAccessApproved: true,
            sellerGrantActive: true,
            sellerLifecycleState: 'BLOCKED',
            sellerOperationalAccess: false,
          }),
        ),
      ),
    ).toThrow(/not permitted/);
  });

  it('denies future operational Seller inventory permissions for a blocked Seller', () => {
    const reflector = {
      getAllAndOverride: jest.fn((key: string) => {
        if (key === 'sabkuchIsPublic') {
          return false;
        }
        return ['seller.inventory.update'];
      }),
    } as unknown as Reflector;
    const guard = new PermissionGuard(reflector);
    expect(() =>
      guard.canActivate(
        contextFor(
          principal({
            permissions: ['seller.inventory.update'],
            sellerAccessApproved: true,
            sellerGrantActive: true,
            sellerLifecycleState: 'BLOCKED',
            sellerOperationalAccess: false,
          }),
        ),
      ),
    ).toThrow(/not permitted/);
  });

  it('denies future operational Seller order permissions for a blocked Seller', () => {
    const reflector = {
      getAllAndOverride: jest.fn((key: string) => {
        if (key === 'sabkuchIsPublic') {
          return false;
        }
        return ['seller.order.update'];
      }),
    } as unknown as Reflector;
    const guard = new PermissionGuard(reflector);
    expect(() =>
      guard.canActivate(
        contextFor(
          principal({
            permissions: ['seller.order.update'],
            sellerAccessApproved: true,
            sellerGrantActive: true,
            sellerLifecycleState: 'BLOCKED',
            sellerOperationalAccess: false,
          }),
        ),
      ),
    ).toThrow(/not permitted/);
  });
});
