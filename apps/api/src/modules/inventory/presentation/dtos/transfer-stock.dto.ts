import { IsContractOptional } from '@shared/validation/is-contract-optional.decorator.js';
import {
  IsNumber,
  IsString,
  IsUUID,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';
import { IsContractDateTime } from '@shared/validation/is-contract-date-time.decorator.js';

export class TransferStockDto {
  @IsUUID('all', { message: 'Product must be a valid identifier.' })
  productId!: string;

  @IsUUID('all', { message: 'Source warehouse must be a valid identifier.' })
  sourceWarehouseId!: string;

  @IsUUID('all', {
    message: 'Destination warehouse must be a valid identifier.',
  })
  destinationWarehouseId!: string;

  @IsNumber({}, { message: 'Quantity must be a number.' })
  @Min(0.001, { message: 'Quantity must be at least 0.001.' })
  quantity!: number;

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
