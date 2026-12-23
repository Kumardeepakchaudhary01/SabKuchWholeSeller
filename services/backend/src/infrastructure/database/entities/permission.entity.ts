import { Column, Entity, PrimaryColumn } from 'typeorm';

@Entity({ schema: 'identity', name: 'permission' })
export class PermissionEntity {
  @PrimaryColumn({ name: 'permission_code', type: 'text' })
  permissionCode!: string;

  @Column({ type: 'text' })
  description!: string;
}
