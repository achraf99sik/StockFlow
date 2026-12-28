import { IsContractOptional } from '@shared/validation/is-contract-optional.decorator.js';
import {
  IsEnum,
  IsNumber,
  IsString,
  IsUUID,
  MaxLength,
  MinLength,
} from 'class-validator';
import { AdjustmentReason } from '@prisma/types/enums.js';
import { IsContractDateTime } from '@shared/validation/is-contract-date-time.decorator.js';

export class AdjustStockDto {
  @IsUUID('all', { message: 'Product must be a valid identifier.' })
  productId!: string;

  @IsUUID('all', { message: 'Warehouse must be a valid identifier.' })
  warehouseId!: string;

  @IsNumber({}, { message: 'Quantity must be a number.' })
  quantity!: number;

  @IsEnum(AdjustmentReason, { message: 'Choose a valid adjustment reason.' })
  reasonCode!: AdjustmentReason;

  @IsString({ message: 'Idempotency key must be text.' })
  @MinLength(1, { message: 'Idempotency key is required.' })
  @MaxLength(255, {
    message: 'Idempotency key must be 255 characters or fewer.',
  })
  idempotencyKey!: string;

  @IsContractOptional()
  @IsString({ message: 'Reference must be text.' })
  @MaxLength(255, { message: 'Reference must be 255 characters or fewer.' })
  reference?: string;

  @IsContractOptional()
  @IsString({ message: 'Notes must be text.' })
  @MaxLength(2000, { message: 'Notes must be 2000 characters or fewer.' })
  notes?: string;

  @IsContractOptional()
  @IsContractDateTime({
    message: 'Occurred at must be a valid date and time.',
  })
  occurredAt?: string;
}
