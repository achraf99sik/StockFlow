import { Inject, Injectable } from '@nestjs/common';
import { Organization } from '@organization/domain/entities/organization.entity.js';
import {
  ORGANIZATION_REPOSITORY,
  type OrganizationRepositoryPort,
} from '@organization/domain/ports/organization.repository.port.js';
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
import {
  accessTtlSeconds,
  refreshTtlSeconds,
} from '@auth-rbac/application/token-ttl.js';
import {
  OrganizationMembershipNotFoundError,
  OrganizationNotFoundError,
} from '@organization/domain/errors/organization-domain.errors.js';

export interface SwitchOrganizationInput {
  userId: string;
  organizationId: string;
  deviceId?: string;
}

export interface SwitchOrganizationResult {
  accessToken: string;
  refreshToken: string;
  accessExpiresIn: number;
  organization: Organization;
}

@Injectable()
export class SwitchOrganizationUseCase {
  constructor(
    @Inject(ORGANIZATION_REPOSITORY)
    private readonly organizationRepository: Pick<
      OrganizationRepositoryPort,
      'findById'
    >,
    @Inject(AUTH_RBAC_REPOSITORY_PORT)
    private readonly authRepository: Pick<
      AuthRbacRepositoryPort,
      | 'findActiveMembership'
      | 'generateRefreshSessionId'
      | 'createRefreshSession'
    >,
    @Inject(AUTH_TOKEN_SERVICE_PORT)
    private readonly tokenService: AuthTokenServicePort,
    @Inject(PASSWORD_HASHER_PORT)
    private readonly passwordHasher: PasswordHasherPort,
  ) {}

  async execute(
    input: SwitchOrganizationInput,
  ): Promise<SwitchOrganizationResult> {
    const organization = await this.organizationRepository.findById(
      input.organizationId,
    );
    if (!organization) throw new OrganizationNotFoundError();

    const membership = await this.authRepository.findActiveMembership(
      input.userId,
      input.organizationId,
    );
    if (!membership) {
      throw new OrganizationMembershipNotFoundError(
        input.organizationId,
        input.userId,
      );
    }

    const sessionId = await this.authRepository.generateRefreshSessionId();
    const accessToken = this.tokenService.issueAccessToken({
      userId: input.userId,
      organizationId: membership.organizationId,
      memberId: membership.memberId,
      roles: membership.roles,
    });
    const refreshToken = this.tokenService.issueRefreshToken({
      userId: input.userId,
      sessionId,
      organizationId: membership.organizationId,
      deviceId: input.deviceId,
    });
    const tokenHash = await this.passwordHasher.hash(refreshToken);
    await this.authRepository.createRefreshSession({
      id: sessionId,
      organizationId: membership.organizationId,
      userId: input.userId,
      deviceId: input.deviceId,
      tokenHash,
      expiresAt: new Date(Date.now() + refreshTtlSeconds() * 1000),
    });

    return {
      accessToken,
      refreshToken,
      accessExpiresIn: accessTtlSeconds(),
      organization,
    };
  }
}
