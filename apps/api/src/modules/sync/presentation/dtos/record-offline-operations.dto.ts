import { IsContractOptional } from '@shared/validation/is-contract-optional.decorator.js';
import { Type } from 'class-transformer';
import {
  ArrayNotEmpty,
  IsArray,
  IsEnum,
  IsInt,
  IsObject,
  IsString,
  IsUUID,
  MaxLength,
  Min,
  MinLength,
  ValidateNested,
} from 'class-validator';
import { SyncEntityType, SyncOperationType } from '@prisma/types/enums.js';
import { IsContractDateTime } from '@shared/validation/is-contract-date-time.decorator.js';

export class SyncOperationDto {
  @IsUUID('all', { message: 'Operation ID must be a valid identifier.' })
  operationId!: string;

  @IsEnum(SyncOperationType, { message: 'Choose a valid operation type.' })
  operationType!: SyncOperationType;

  @IsEnum(SyncEntityType, { message: 'Choose a valid entity type.' })
  entityType!: SyncEntityType;

  @IsContractOptional()
  @IsUUID('all', { message: 'Entity must be a valid identifier.' })
  entityId?: string;

  @IsObject({ message: 'Payload must be an object.' })
  payload!: Record<string, unknown>;

  @IsContractOptional()
  @IsInt({ message: 'Base version must be a whole number.' })
  @Min(0, { message: 'Base version cannot be negative.' })
  baseVersion?: number;

  @IsContractOptional()
  @IsContractDateTime({
    message: 'Client created at must be a valid date and time.',
  })
  clientCreatedAt?: string;
}

export class RecordOfflineOperationsDto {
  @IsUUID('all', { message: 'Device must be a valid identifier.' })
  deviceId!: string;

  @IsString({ message: 'Device name must be text.' })
  @MinLength(1, { message: 'Device name is required.' })
  @MaxLength(200, { message: 'Device name must be 200 characters or fewer.' })
  deviceName!: string;

  @IsContractOptional()
  @IsString({ message: 'Platform must be text.' })
  @MaxLength(100, { message: 'Platform must be 100 characters or fewer.' })
  platform?: string;

  @IsArray({ message: 'Operations must be a list.' })
  @ArrayNotEmpty({ message: 'Provide at least one operation.' })
  @ValidateNested({
    each: true,
    message: 'Each operation must be an object.',
  })
  @Type(() => SyncOperationDto)
  operations!: SyncOperationDto[];
}
