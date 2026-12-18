import { Organization } from "@organization/domain/entities/organization.entity.js";

export const ORGANIZATION_REPOSITORY = Symbol('ORGANIZATION_REPOSITORY');

export interface OrganizationRepositoryPort {
  findById(id: string): Promise<Organization | null>;
  findBySlug(slug: string): Promise<Organization | null>;
  findAllByMemberUserId(userId: string): Promise<Organization[]>;
  create(organization: Organization): Promise<Organization>;
  update(organization: Organization): Promise<Organization>;
  claimNextChangeSequence(organizationId: string): Promise<bigint>;
}