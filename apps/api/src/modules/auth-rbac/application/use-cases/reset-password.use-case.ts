import { createHash } from 'node:crypto';
import { Inject, Injectable } from '@nestjs/common';
import {
  AUTH_RBAC_REPOSITORY_PORT,
  type AuthRbacRepositoryPort,
} from '@auth-rbac/domain/ports/auth-rbac.repository.port.js';
import {
  PASSWORD_HASHER_PORT,
  type PasswordHasherPort,
} from '@auth-rbac/domain/ports/password-hasher.port.js';
import { PasswordHash } from '@auth-rbac/domain/value-objects/password-hash.vo.js';
import { AuthValidationError } from '@auth-rbac/domain/errors/auth-domain.errors.js';

export interface ResetPasswordInput {
  token: string;
  password: string;
}

function resetTokenHash(token: string): string {
  return createHash('sha256').update(token).digest('hex');
}

@Injectable()
export class ResetPasswordUseCase {
  constructor(
    @Inject(AUTH_RBAC_REPOSITORY_PORT)
    private readonly authRepository: Pick<
      AuthRbacRepositoryPort,
      'resetPasswordWithToken'
    >,
    @Inject(PASSWORD_HASHER_PORT)
    private readonly passwordHasher: PasswordHasherPort,
  ) {}

  async execute(input: ResetPasswordInput): Promise<void> {
    const token = input.token.trim();
    if (!token) {
      throw new AuthValidationError(
        'AUTH_RESET_TOKEN_REQUIRED',
        'Reset token is required.',
        { field: 'token' },
      );
    }
    if (input.password.length < 8 || input.password.length > 128) {
      throw new AuthValidationError(
        'AUTH_PASSWORD_INVALID',
        'Password must be between 8 and 128 characters.',
        { minLength: 8, maxLength: 128 },
      );
    }
    const rawHash = await this.passwordHasher.hash(input.password);
    const passwordHash = PasswordHash.fromHash(rawHash);
    await this.authRepository.resetPasswordWithToken(
      resetTokenHash(token),
      passwordHash.value,
    );
  }
}
