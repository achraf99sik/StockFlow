import { Inject, Injectable } from '@nestjs/common';
import {
  AUTH_RBAC_REPOSITORY_PORT,
  type AuthRbacRepositoryPort,
} from '@auth-rbac/domain/ports/auth-rbac.repository.port.js';
import {
  AUTH_TOKEN_SERVICE_PORT,
  type AuthTokenServicePort,
} from '@auth-rbac/domain/ports/auth-token-service.port.js';
import {
  PASSWORD_HASHER_PORT,
  type PasswordHasherPort,
} from '@auth-rbac/domain/ports/password-hasher.port.js';
import { InvalidCredentialsError } from '@auth-rbac/domain/errors/invalid-credentials.error.js';

export interface LogOutInput {
  refreshToken: string;
}

@Injectable()
export class LogOutUseCase {
  constructor(
    @Inject(AUTH_RBAC_REPOSITORY_PORT)
    private readonly authRepository: Pick<
      AuthRbacRepositoryPort,
      'findRefreshSessionById' | 'revokeRefreshSession'
    >,
    @Inject(PASSWORD_HASHER_PORT)
    private readonly passwordHasher: PasswordHasherPort,
    @Inject(AUTH_TOKEN_SERVICE_PORT)
    private readonly tokenService: AuthTokenServicePort,
  ) {}

  async execute(input: LogOutInput): Promise<void> {
    let payload;
    try {
      payload = this.tokenService.verifyRefreshToken(input.refreshToken);
    } catch {
      throw new InvalidCredentialsError();
    }

    const session = await this.authRepository.findRefreshSessionById(
      payload.sid,
    );
    if (
      !session ||
      session.userId !== payload.sub ||
      session.organizationId !== payload.orgId ||
      session.revokedAt !== null ||
      session.replacedById !== null ||
      session.expiresAt <= new Date() ||
      !(await this.passwordHasher.verify(input.refreshToken, session.tokenHash))
    ) {
      throw new InvalidCredentialsError();
    }

    await this.authRepository.revokeRefreshSession(session.id, payload.sub);
  }
}
