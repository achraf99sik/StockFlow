import { IsUUID } from 'class-validator';

export class InspectSynchronizationStatusDto {
  @IsUUID('all', { message: 'Device must be a valid identifier.' })
  deviceId!: string;
}
