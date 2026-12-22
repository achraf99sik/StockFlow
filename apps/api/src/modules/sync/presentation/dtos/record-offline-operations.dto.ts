import { Type } from 'class-transformer';
import {
  ArrayNotEmpty,
  IsArray,
  IsDateString,
  IsEnum,
  IsInt,
  IsObject,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
  Min,
  MinLength,
  ValidateNested,
} from 'class-validator';
import {
  SyncEntityType,
  SyncOperationType,
} from '@prisma/types/enums.js';

export class SyncOperationDto {
  @IsUUID()
  operationId!: string;

  @IsEnum(SyncOperationType)
  operationType!: SyncOperationType;

  @IsEnum(SyncEntityType)
  entityType!: SyncEntityType;

  @IsOptional()
  @IsUUID()
  entityId?: string;

  @IsObject()
  payload!: Record<string, unknown>;

  @IsOptional()
  @IsInt()
  @Min(0)
  baseVersion?: number;

  @IsOptional()
  @IsDateString()
  clientCreatedAt?: string;
}

export class RecordOfflineOperationsDto {
  @IsUUID()
  deviceId!: string;

  @IsString()
  @MinLength(1)
  @MaxLength(200)
  deviceName!: string;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  platform?: string;

  @IsArray()
  @ArrayNotEmpty()
  @ValidateNested({ each: true })
  @Type(() => SyncOperationDto)
  operations!: SyncOperationDto[];
}