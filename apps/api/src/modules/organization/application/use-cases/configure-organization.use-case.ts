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
  OrganizationNotFoundError,
  OrganizationPermissionDeniedError,
  OrganizationUpdateEmptyError,
} from '@organization/domain/errors/organization-domain.errors.js';

export interface ConfigureOrganizationInput {
  organizationId: string;
  actorMemberId: string;
  name?: string;
  timezone?: string;
  defaultCurrency?: string;
  allowNegativeStock?: boolean;
}

@Injectable()
export class ConfigureOrganizationUseCase {
  constructor(
    @Inject(ORGANIZATION_REPOSITORY)
    private readonly organizationRepository: Pick<
      OrganizationRepositoryPort,
      'findById' | 'update'
    >,
    @Inject(AUTH_RBAC_REPOSITORY_PORT)
    private readonly authRepository: Pick<
      AuthRbacRepositoryPort,
      'getMemberAuthorization'
    >,
  ) {}

  async execute(input: ConfigureOrganizationInput): Promise<Organization> {
    await this.requirePermission(input.organizationId, input.actorMemberId);
    if (
      input.name === undefined &&
      input.timezone === undefined &&
      input.defaultCurrency === undefined &&
      input.allowNegativeStock === undefined
    ) {
      throw new OrganizationUpdateEmptyError();
    }

    const organization = await this.organizationRepository.findById(
      input.organizationId,
    );
    if (!organization) throw new OrganizationNotFoundError();

    organization.updateSettings({
      name: input.name,
      timezone: input.timezone,
      defaultCurrency: input.defaultCurrency,
      allowNegativeStock: input.allowNegativeStock,
    });
    return this.organizationRepository.update(organization);
  }

  private async requirePermission(
    organizationId: string,
    memberId: string,
  ): Promise<void> {
    const actor = await this.authRepository.getMemberAuthorization(
      organizationId,
      memberId,
    );
    if (
      !actor ||
      actor.status !== 'ACTIVE' ||
      !actor.permissions.includes('org.configure')
    ) {
      throw new OrganizationPermissionDeniedError('org.configure');
    }
  }
}
