import { Inject, Injectable } from '@nestjs/common';
import {
  AUTH_RBAC_REPOSITORY_PORT,
  type AuthRbacRepositoryPort,
  type AuthUserRecord,
  type OrganizationMembershipRecord,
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
import { EmailAddress } from '@auth-rbac/domain/value-objects/email-address.vo.js';
import {
  accessTtlSeconds,
  refreshTtlSeconds,
} from '@auth-rbac/application/token-ttl.js';

export interface LogInInput {
  email: string;
  password: string;
  organizationId?: string;
  deviceId?: string;
}

export interface LogInResult {
  accessToken: string;
  refreshToken?: string;
  accessExpiresIn: number;
  user: AuthUserRecord;
  memberships: OrganizationMembershipRecord[];
  organizationId?: string;
  memberId?: string;
  roles?: string[];
}

@Injectable()
export class LogInUseCase {
  constructor(
    @Inject(AUTH_RBAC_REPOSITORY_PORT)
    private readonly authRepository: Pick<
      AuthRbacRepositoryPort,
      | 'findUserForLogin'
      | 'findActiveMembershipsForUser'
      | 'generateRefreshSessionId'
      | 'createRefreshSession'
    >,
    @Inject(PASSWORD_HASHER_PORT)
    private readonly passwordHasher: PasswordHasherPort,
    @Inject(AUTH_TOKEN_SERVICE_PORT)
    private readonly tokenService: AuthTokenServicePort,
  ) {}

  async execute(input: LogInInput): Promise<LogInResult> {
    const email = EmailAddress.create(input.email);
    const user = await this.authRepository.findUserForLogin(email.value);

    if (
      !user ||
      !user.isActive ||
      !(await this.passwordHasher.verify(input.password, user.passwordHash))
    ) {
      throw new InvalidCredentialsError();
    }

    const memberships = await this.authRepository.findActiveMembershipsForUser(
      user.id,
    );
    let membership: OrganizationMembershipRecord | undefined;

    if (input.organizationId) {
      membership = memberships.find(
        (candidate) => candidate.organizationId === input.organizationId,
      );
      if (!membership) {
        throw new InvalidCredentialsError();
      }
    } else if (memberships.length === 1) {
      membership = memberships[0];
    }

    const accessToken = this.tokenService.issueAccessToken({
      userId: user.id,
      organizationId: membership?.organizationId,
      memberId: membership?.memberId,
      roles: membership?.roles,
    });

    let refreshToken: string | undefined;
    if (membership) {
      const sessionId = await this.authRepository.generateRefreshSessionId();
      refreshToken = this.tokenService.issueRefreshToken({
        userId: user.id,
        sessionId,
        organizationId: membership.organizationId,
        deviceId: input.deviceId,
      });
      const tokenHash = await this.passwordHasher.hash(refreshToken);
      await this.authRepository.createRefreshSession({
        id: sessionId,
        organizationId: membership.organizationId,
        userId: user.id,
        deviceId: input.deviceId,
        tokenHash,
        expiresAt: new Date(Date.now() + refreshTtlSeconds() * 1000),
      });
    }

    const { passwordHash: _passwordHash, ...publicUser } = user;
    return {
      accessToken,
      refreshToken,
      accessExpiresIn: accessTtlSeconds(),
      user: publicUser,
      memberships,
      organizationId: membership?.organizationId,
      memberId: membership?.memberId,
      roles: membership?.roles,
    };
  }
}
