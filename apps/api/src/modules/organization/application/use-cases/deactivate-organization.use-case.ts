import { Inject, Injectable } from '@nestjs/common';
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
} from '@organization/domain/errors/organization-domain.errors.js';

export interface DeactivateOrganizationInput {
  organizationId: string;
  actorMemberId: string;
}

@Injectable()
export class DeactivateOrganizationUseCase {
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

  async execute(input: DeactivateOrganizationInput): Promise<void> {
    const actor = await this.authRepository.getMemberAuthorization(
      input.organizationId,
      input.actorMemberId,
    );
    if (
      !actor ||
      actor.status !== 'ACTIVE' ||
      !actor.permissions.includes('org.configure')
    ) {
      throw new OrganizationPermissionDeniedError('org.configure');
    }

    const organization = await this.organizationRepository.findById(
      input.organizationId,
    );
    if (!organization) throw new OrganizationNotFoundError();

    organization.deactivate();
    await this.organizationRepository.update(organization);
  }
}
