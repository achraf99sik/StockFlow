import { IsContractOptional } from '@shared/validation/is-contract-optional.decorator.js';
import { Type } from 'class-transformer';
import { IsInt, Max, Min } from 'class-validator';

export class PullChangesDto {
  @IsContractOptional()
  @Type(() => Number)
  @IsInt({ message: 'After sequence must be a whole number.' })
  @Min(0, { message: 'After sequence cannot be negative.' })
  after?: number;

  @IsContractOptional()
  @Type(() => Number)
  @IsInt({ message: 'Limit must be a whole number.' })
  @Min(1, { message: 'Limit must be at least 1.' })
  @Max(100, { message: 'Limit must be at most 100.' })
  limit?: number;
}
