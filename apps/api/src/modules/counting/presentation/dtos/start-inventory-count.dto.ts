import { IsString, IsUUID, MaxLength, MinLength } from 'class-validator';

export class StartInventoryCountDto {
  @IsUUID('all', { message: 'Warehouse must be a valid identifier.' })
  warehouseId!: string;

  @IsString({ message: 'Count name must be text.' })
  @MinLength(1, { message: 'Count name is required.' })
  @MaxLength(200, { message: 'Count name must be 200 characters or fewer.' })
  name!: string;
}
