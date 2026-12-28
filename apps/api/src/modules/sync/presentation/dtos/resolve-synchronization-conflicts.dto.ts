import { IsEnum } from 'class-validator';

export class ResolveSynchronizationConflictDto {
  @IsEnum(['REJECTED', 'RETRY'], { message: 'Choose REJECTED or RETRY.' })
  resolution!: 'REJECTED' | 'RETRY';
}
