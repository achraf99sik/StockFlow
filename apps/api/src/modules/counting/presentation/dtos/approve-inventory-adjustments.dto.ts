import { IsUUID } from 'class-validator';

export class ApproveInventoryAdjustmentsDto {
  @IsUUID()
  sessionId!: string;
}