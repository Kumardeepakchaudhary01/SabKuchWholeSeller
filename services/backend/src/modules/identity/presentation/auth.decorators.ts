import { SetMetadata } from '@nestjs/common';

import type { RoleCode } from '../domain/identity.types';

export const IS_PUBLIC_KEY = 'sabkuchIsPublic';
export const PERMISSIONS_KEY = 'sabkuchPermissions';
export const ACTIVE_ROLE_KEY = 'sabkuchActiveRole';
export const OBJECT_SCOPE_KEY = 'sabkuchObjectScope';
export const ADMIN_ONLY_KEY = 'sabkuchAdminOnly';

export const Public = (): ReturnType<typeof SetMetadata> => SetMetadata(IS_PUBLIC_KEY, true);

export const RequirePermissions = (...permissions: string[]): ReturnType<typeof SetMetadata> =>
  SetMetadata(PERMISSIONS_KEY, permissions);

export const RequireActiveRole = (...roles: RoleCode[]): ReturnType<typeof SetMetadata> =>
  SetMetadata(ACTIVE_ROLE_KEY, roles);

export interface ObjectScopeMetadata {
  param: string;
}

export const ObjectScope = (metadata: ObjectScopeMetadata): ReturnType<typeof SetMetadata> =>
  SetMetadata(OBJECT_SCOPE_KEY, metadata);

export const AdminOnly = (): ReturnType<typeof SetMetadata> => SetMetadata(ADMIN_ONLY_KEY, true);
