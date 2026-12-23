import { Entity, PrimaryColumn } from 'typeorm';

@Entity({ schema: 'identity', name: 'role' })
export class RoleEntity {
  @PrimaryColumn({ name: 'role_code', type: 'text' })
  roleCode!: string;
}
