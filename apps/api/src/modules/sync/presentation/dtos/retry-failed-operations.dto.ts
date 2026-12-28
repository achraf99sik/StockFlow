import { IsUUID } from 'class-validator';

export class RetryFailedOperationsDto {
  @IsUUID('all', { message: 'Device must be a valid identifier.' })
  deviceId!: string;
}
