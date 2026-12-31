import { createHash } from 'node:crypto';
import { Inject, Injectable } from '@nestjs/common';
import {
  AUTH_RBAC_REPOSITORY_PORT,
  type AuthRbacRepositoryPort,
  type OrganizationMembershipRecord,
} from '@auth-rbac/domain/ports/auth-rbac.repository.port.js';
import { AuthValidationError } from '@auth-rbac/domain/errors/auth-domain.errors.js';

export interface AcceptInvitationInput {
  token: string;
  userId: string;
}

function invitationTokenHash(token: string): string {
  return createHash('sha256').update(token).digest('hex');
}

@Injectable()
export class AcceptInvitationUseCase {
  constructor(
    @Inject(AUTH_RBAC_REPOSITORY_PORT)
    private readonly authRepository: Pick<
      AuthRbacRepositoryPort,
      'acceptInvitation'
    >,
  ) {}

  async execute(
    input: AcceptInvitationInput,
  ): Promise<OrganizationMembershipRecord> {
    const token = input.token.trim();
    if (!token) {
      throw new AuthValidationError(
        'AUTH_INVITATION_TOKEN_REQUIRED',
        'Invitation token is required.',
        { field: 'token' },
      );
    }
    return this.authRepository.acceptInvitation(
      invitationTokenHash(token),
      input.userId,
    );
  }
}
