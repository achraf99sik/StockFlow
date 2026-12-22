import { IsUUID } from 'class-validator';

export class RetryFailedOperationsDto {
  @IsUUID()
  deviceId!: string;
}