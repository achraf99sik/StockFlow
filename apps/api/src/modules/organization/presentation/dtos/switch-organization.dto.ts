import { IsOptional, IsUUID } from 'class-validator';

export class SwitchOrganizationDto {
  @IsUUID()
  organizationId!: string;

  @IsOptional()
  @IsUUID()
  deviceId?: string;
}
