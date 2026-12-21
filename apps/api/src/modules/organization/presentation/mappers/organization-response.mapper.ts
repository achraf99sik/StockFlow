import type { Organization } from '@organization/domain/entities/organization.entity.js';
import {
  OrganizationResponseDto,
} from '../dtos/organization-response.dto.js';

export function toOrganizationResponseDto(
  org: Organization,
): OrganizationResponseDto {
  return {
    id: org.id,
    name: org.name,
    slug: org.slug,
    timezone: org.timezone,
    defaultCurrency: org.defaultCurrency,
    allowNegativeStock: org.allowNegativeStock,
    createdAt: org.createdAt.toISOString(),
    updatedAt: org.updatedAt.toISOString(),
  };
}

