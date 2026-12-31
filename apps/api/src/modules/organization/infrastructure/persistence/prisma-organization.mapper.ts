import { Organization } from "@organization/domain/entities/organization.entity.js";
import type {
  OrganizationCreateInput,
  OrganizationModel,
  OrganizationUpdateInput,
} from "@prisma/types/models.js";

export class PrismaOrganizationMapper {
  static toDomain(row: OrganizationModel): Organization {
    return Organization.rehydrate({
      id: row.id,
      name: row.name,
      slug: row.slug,
      timezone: row.timezone,
      defaultCurrency: row.defaultCurrency,
      allowNegativeStock: row.allowNegativeStock,
      nextChangeSequence: row.nextChangeSequence,
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
      deletedAt: row.deletedAt,
    });
  }
  static toCreateInput(org: Organization): OrganizationCreateInput {
    return {
      ...(org.id ? { id: org.id } : {}),
      name: org.name,
      slug: org.slug,
      timezone: org.timezone,
      defaultCurrency: org.defaultCurrency,
      allowNegativeStock: org.allowNegativeStock,
      nextChangeSequence: org.nextChangeSequence,
      createdAt: org.createdAt,
      updatedAt: org.updatedAt,
      deletedAt: org.deletedAt,
    };
  }

  static toUpdateInput(org: Organization): OrganizationUpdateInput {
    return {
      name: org.name,
      slug: org.slug,
      timezone: org.timezone,
      defaultCurrency: org.defaultCurrency,
      allowNegativeStock: org.allowNegativeStock,
      nextChangeSequence: org.nextChangeSequence,
      deletedAt: org.deletedAt,
    };
  }
}