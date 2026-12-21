import { IsUUID } from 'class-validator';

export class ReviewCountDifferencesDto {
  @IsUUID()
  sessionId!: string;
}