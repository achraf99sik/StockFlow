import { IsContractOptional } from '@shared/validation/is-contract-optional.decorator.js';
import { IsUUID } from 'class-validator';

export class SwitchOrganizationDto {
  @IsUUID('all', { message: 'Organization must be a valid identifier.' })
  organizationId!: string;

  @IsContractOptional()
  @IsUUID('all', { message: 'Device must be a valid identifier.' })
  deviceId?: string;
}
