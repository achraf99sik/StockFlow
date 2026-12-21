import { IsString, MaxLength, MinLength } from 'class-validator';

export class ReverseStockMovementDto {
  @IsString()
  @MinLength(1)
  @MaxLength(255)
  idempotencyKey!: string;

  @IsString()
  @MinLength(1)
  @MaxLength(2000)
  reason!: string;
}