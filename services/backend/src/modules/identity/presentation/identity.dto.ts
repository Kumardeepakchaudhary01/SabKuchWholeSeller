import { IsIn } from 'class-validator';

export class SetActiveRoleDto {
  @IsIn(['BUYER', 'SELLER'])
  role!: 'BUYER' | 'SELLER';
}
