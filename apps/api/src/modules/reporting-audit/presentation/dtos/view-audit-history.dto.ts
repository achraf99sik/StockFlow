import { IsContractOptional } from '@shared/validation/is-contract-optional.decorator.js';
import { Type } from 'class-transformer';
import { IsInt, IsString, IsUUID, Max, MaxLength, Min } from 'class-validator';
import { IsContractDateTime } from '@shared/validation/is-contract-date-time.decorator.js';

export class ViewAuditHistoryDto {
  @IsContractOptional()
  @IsUUID('all', { message: 'Member must be a valid identifier.' })
  memberId?: string;

  @IsContractOptional()
  @IsString({ message: 'Action must be text.' })
  @MaxLength(100, { message: 'Action must be 100 characters or fewer.' })
  action?: string;

  @IsContractOptional()
  @IsString({ message: 'Entity type must be text.' })
  @MaxLength(100, { message: 'Entity type must be 100 characters or fewer.' })
  entityType?: string;

  @IsContractOptional()
  @IsContractDateTime({ message: 'From must be a valid date and time.' })
  from?: string;

  @IsContractOptional()
  @IsContractDateTime({ message: 'To must be a valid date and time.' })
  to?: string;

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
