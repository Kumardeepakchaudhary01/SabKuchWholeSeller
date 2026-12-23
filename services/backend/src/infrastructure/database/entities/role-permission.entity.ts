import { Entity, PrimaryColumn } from 'typeorm';

@Entity({ schema: 'identity', name: 'role_permission' })
export class RolePermissionEntity {
  @PrimaryColumn({ name: 'role_code', type: 'text' })
  roleCode!: string;

  @PrimaryColumn({ name: 'permission_code', type: 'text' })
  permissionCode!: string;
}
