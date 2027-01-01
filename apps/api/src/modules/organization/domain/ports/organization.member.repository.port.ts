const ORGANIZATION_MEMBER_REPOSITORY = Symbol('ORGANIZATION_MEMBER_REPOSITORY');

export interface CreateOrganizationMemberInput {
  userId: string;
}

interface OrganizationMemberRepositoryPort {
  create(input: CreateOrganizationMemberInput): Promise<void>;
}