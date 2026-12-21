import { IsOptional, IsString, MaxLength } from 'class-validator';

export class CancelInventoryCountDto {
  @IsOptional()
  @IsString()
  @MaxLength(2000)
  reason?: string;
}
