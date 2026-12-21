import { IsString, IsUUID, MaxLength, MinLength } from 'class-validator';

export class StartInventoryCountDto {
  @IsUUID()
  warehouseId!: string;

  @IsString()
  @MinLength(1)
  @MaxLength(200)
  name!: string;
}