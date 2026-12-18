import { Organization } from '@organization/domain/entities/organization.entity.js';
import type { CreateOrganizationMemberInput } from './organization.member.repository.port.js';

export const ORGANIZATION_CREATION_PORT = Symbol('ORGANIZATION_CREATION_PORT');

export interface OrganizationCreationPort {
  createWithInitialOwner(input: {
    organization: Organization;
    ownerMember: CreateOrganizationMemberInput;
  }): Promise<Organization>;
}