import { IsUUID } from 'class-validator';

export class InspectSynchronizationStatusDto {
  @IsUUID()
  deviceId!: string;
}