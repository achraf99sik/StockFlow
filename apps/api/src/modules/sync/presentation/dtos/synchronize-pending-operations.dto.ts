import { IsUUID } from 'class-validator';

export class SynchronizePendingOperationsDto {
  @IsUUID()
  deviceId!: string;
}