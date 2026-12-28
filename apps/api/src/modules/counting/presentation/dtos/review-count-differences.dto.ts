import { IsUUID } from 'class-validator';

export class ReviewCountDifferencesDto {
  @IsUUID('all', { message: 'Count session must be a valid identifier.' })
  sessionId!: string;
}
