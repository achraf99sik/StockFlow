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
import { OrganizationNotFoundError } from '@organization/domain/errors/organization-domain.errors.js';

export interface SwitchOrganizationInput {
  userId: string;
  organizationId: string;
}

export interface SwitchOrganizationResult {
  accessToken: string;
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
      'findActiveMembership'
    >,
    @Inject(AUTH_TOKEN_SERVICE_PORT)
    private readonly tokenService: AuthTokenServicePort,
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
    if (!membership) throw new OrganizationNotFoundError();

    return {
      accessToken: this.tokenService.issueAccessToken({
        userId: input.userId,
        organizationId: membership.organizationId,
        memberId: membership.memberId,
        roles: membership.roles,
      }),
      organization,
    };
  }
}
