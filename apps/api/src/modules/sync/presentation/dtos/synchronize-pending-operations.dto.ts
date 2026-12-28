import { IsUUID } from 'class-validator';

export class SynchronizePendingOperationsDto {
  @IsUUID('all', { message: 'Device must be a valid identifier.' })
  deviceId!: string;
}
