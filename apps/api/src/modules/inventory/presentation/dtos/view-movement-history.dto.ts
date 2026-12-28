import { IsContractOptional } from '@shared/validation/is-contract-optional.decorator.js';
import { Type } from 'class-transformer';
import { IsEnum, IsInt, IsUUID, Max, Min } from 'class-validator';
import { StockMovementType } from '@prisma/types/enums.js';
import { IsContractDateTime } from '@shared/validation/is-contract-date-time.decorator.js';

export class ViewMovementHistoryDto {
  @IsContractOptional()
  @IsContractDateTime({ message: 'From must be a valid date and time.' })
  from?: string;

  @IsContractOptional()
  @IsContractDateTime({ message: 'To must be a valid date and time.' })
  to?: string;

  @IsContractOptional()
  @IsEnum(StockMovementType, {
    message: 'Choose a valid stock movement type.',
  })
  type?: StockMovementType;

  @IsContractOptional()
  @IsUUID('all', { message: 'Product must be a valid identifier.' })
  productId?: string;

  @IsContractOptional()
  @IsUUID('all', { message: 'Warehouse must be a valid identifier.' })
  warehouseId?: string;

  @IsContractOptional()
  @Type(() => Number)
  @IsInt({ message: 'Page must be a whole number.' })
  @Min(1, { message: 'Page must be at least 1.' })
  page?: number;

  @IsContractOptional()
  @Type(() => Number)
  @IsInt({ message: 'Limit must be a whole number.' })
  @Min(1, { message: 'Limit must be at least 1.' })
  @Max(100, { message: 'Limit must be at most 100.' })
  limit?: number;
}
