import type { Organization } from '@organization/domain/entities/organization.entity.js';
import {
  OrganizationResponseDto,
  SwitchOrganizationResponseDto,
} from '../dtos/organization-response.dto.js';
import type { SwitchOrganizationResult } from '@organization/application/use-cases/switch-organization.use-case.js';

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

export function toSwitchOrganizationResponseDto(
  result: SwitchOrganizationResult,
): SwitchOrganizationResponseDto {
  return {
    accessToken: result.accessToken,
    refreshToken: result.refreshToken,
    accessExpiresIn: result.accessExpiresIn,
    organization: toOrganizationResponseDto(result.organization),
  };
}
