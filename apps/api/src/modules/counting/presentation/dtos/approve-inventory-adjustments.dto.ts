import { IsUUID } from 'class-validator';

export class ApproveInventoryAdjustmentsDto {
  @IsUUID('all', { message: 'Count session must be a valid identifier.' })
  sessionId!: string;
}
