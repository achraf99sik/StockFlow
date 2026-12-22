import { IsEnum } from 'class-validator';

export class ResolveSynchronizationConflictDto {
  @IsEnum(['REJECTED', 'RETRY'])
  resolution!: 'REJECTED' | 'RETRY';
}