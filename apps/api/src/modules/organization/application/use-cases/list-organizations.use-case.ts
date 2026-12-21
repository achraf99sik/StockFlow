import { Inject, Injectable } from '@nestjs/common';
import { Organization } from '@organization/domain/entities/organization.entity.js';
import {
  ORGANIZATION_REPOSITORY,
  type OrganizationRepositoryPort,
} from '@organization/domain/ports/organization.repository.port.js';

@Injectable()
export class ListOrganizationsUseCase {
  constructor(
    @Inject(ORGANIZATION_REPOSITORY)
    private readonly organizationRepository: Pick<
      OrganizationRepositoryPort,
      'findAllByMemberUserId'
    >,
  ) {}

  async execute(userId: string): Promise<Organization[]> {
    return this.organizationRepository.findAllByMemberUserId(userId);
  }
}
