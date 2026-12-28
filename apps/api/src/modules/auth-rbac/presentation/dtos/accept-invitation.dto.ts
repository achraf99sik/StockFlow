import { IsString, MinLength } from 'class-validator';

export class AcceptInvitationDto {
  @IsString({ message: 'Invitation token must be text.' })
  @MinLength(1, { message: 'Invitation token is required.' })
  token!: string;
}
