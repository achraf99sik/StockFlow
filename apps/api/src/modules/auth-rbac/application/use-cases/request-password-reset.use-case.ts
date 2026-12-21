import { createHash, randomBytes } from 'node:crypto';
import { Inject, Injectable } from '@nestjs/common';
import {
  AUTH_RBAC_REPOSITORY_PORT,
  type AuthRbacRepositoryPort,
} from '@auth-rbac/domain/ports/auth-rbac.repository.port.js';
import {
  VERIFICATION_DISPATCH_PORT,
  type VerificationDispatchPort,
} from '@auth-rbac/domain/ports/verification-dispatch.port.js';
import { EmailAddress } from '@auth-rbac/domain/value-objects/email-address.vo.js';

export interface RequestPasswordResetInput {
  email: string;
}

function resetTokenHash(token: string): string {
  return createHash('sha256').update(token).digest('hex');
}

@Injectable()
export class RequestPasswordResetUseCase {
  constructor(
    @Inject(AUTH_RBAC_REPOSITORY_PORT)
    private readonly authRepository: Pick<
      AuthRbacRepositoryPort,
      'findUserByEmail' | 'createPasswordResetToken'
    >,
    @Inject(VERIFICATION_DISPATCH_PORT)
    private readonly verificationDispatch: VerificationDispatchPort,
  ) {}

  async execute(input: RequestPasswordResetInput): Promise<void> {
    const email = EmailAddress.create(input.email);
    const user = await this.authRepository.findUserByEmail(email.value);
    if (!user || !user.isActive) return;

    const token = randomBytes(32).toString('hex');
    await this.authRepository.createPasswordResetToken(
      user.id,
      resetTokenHash(token),
      new Date(Date.now() + 60 * 60 * 1000),
    );
    await this.verificationDispatch.sendPasswordReset(
      user.id,
      user.email,
      token,
    );
  }
}
