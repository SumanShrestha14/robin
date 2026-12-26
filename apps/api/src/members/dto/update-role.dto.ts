import { ORG_ROLES } from '@robin/constants';
import { IsEnum } from 'class-validator';
import type { OrgRole } from '@robin/types';

export class UpdateRoleDto {
  @IsEnum(ORG_ROLES)
  role!: OrgRole;
}
