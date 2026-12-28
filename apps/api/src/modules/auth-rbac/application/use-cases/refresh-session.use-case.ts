import { Inject, Injectable } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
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
import {
  accessTtlSeconds,
  refreshTtlSeconds,
} from '@auth-rbac/application/token-ttl.js';

export interface RefreshSessionInput {
  refreshToken: string;
}

export interface RefreshSessionResult {
  accessToken: string;
  refreshToken: string;
  accessExpiresIn: number;
}

@Injectable()
export class RefreshSessionUseCase {
  constructor(
    @Inject(AUTH_RBAC_REPOSITORY_PORT)
    private readonly authRepository: Pick<
      AuthRbacRepositoryPort,
      'findRefreshSessionById' | 'findActiveMembership' | 'rotateRefreshSession'
    >,
    @Inject(PASSWORD_HASHER_PORT)
    private readonly passwordHasher: PasswordHasherPort,
    @Inject(AUTH_TOKEN_SERVICE_PORT)
    private readonly tokenService: AuthTokenServicePort,
  ) {}

  async execute(input: RefreshSessionInput): Promise<RefreshSessionResult> {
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

    const membership = await this.authRepository.findActiveMembership(
      payload.sub,
      payload.orgId,
    );
    if (!membership) {
      throw new InvalidCredentialsError();
    }

    const nextSessionId = randomUUID();
    const accessToken = this.tokenService.issueAccessToken({
      userId: payload.sub,
      organizationId: membership.organizationId,
      memberId: membership.memberId,
      roles: membership.roles,
    });
    const refreshToken = this.tokenService.issueRefreshToken({
      userId: payload.sub,
      sessionId: nextSessionId,
      organizationId: membership.organizationId,
      deviceId: payload.deviceId,
    });
    const tokenHash = await this.passwordHasher.hash(refreshToken);

    await this.authRepository.rotateRefreshSession({
      previousSessionId: session.id,
      nextSessionId,
      organizationId: membership.organizationId,
      userId: payload.sub,
      deviceId: payload.deviceId,
      tokenHash,
      expiresAt: new Date(Date.now() + refreshTtlSeconds() * 1000),
    });

    return {
      accessToken,
      refreshToken,
      accessExpiresIn: accessTtlSeconds(),
    };
  }
}
