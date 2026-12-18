export const ORGANIZATION_MEMBER_REPOSITORY = Symbol('ORGANIZATION_MEMBER_REPOSITORY');

export interface CreateOrganizationMemberInput {
  id?: string;
  organizationId: string;
  userId: string;
}

export interface OrganizationMemberRepositoryPort {
  create(input: CreateOrganizationMemberInput): Promise<void>;
}