import { IsString, MaxLength, MinLength } from 'class-validator';

export class ReverseStockMovementDto {
  @IsString({ message: 'Idempotency key must be text.' })
  @MinLength(1, { message: 'Idempotency key is required.' })
  @MaxLength(255, {
    message: 'Idempotency key must be 255 characters or fewer.',
  })
  idempotencyKey!: string;

  @IsString({ message: 'Reason must be text.' })
  @MinLength(1, { message: 'Reason is required.' })
  @MaxLength(2000, { message: 'Reason must be 2000 characters or fewer.' })
  reason!: string;
}
