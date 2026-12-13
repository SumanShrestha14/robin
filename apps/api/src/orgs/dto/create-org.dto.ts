import { IsString, isString, MinLength } from 'class-validator';
import type { CreateOrgInput } from '@robin/types';

export class CreateOrgDto implements CreateOrgInput{
  @IsString()
  @MinLength(2)
  name!: string;
}
