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
import { verifyRefreshSession } from '@auth-rbac/application/services/refresh-session-verifier.js';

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
    const { payload, session } = await verifyRefreshSession(
      input.refreshToken,
      {
        authRepository: this.authRepository,
        passwordHasher: this.passwordHasher,
        tokenService: this.tokenService,
      },
    );

    await this.authRepository.revokeRefreshSession(session.id, payload.sub);
  }
}
