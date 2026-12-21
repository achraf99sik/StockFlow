export interface OrganizationResponseDto {
  id: string;
  name: string;
  slug: string;
  timezone: string;
  defaultCurrency: string;
  allowNegativeStock: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface SwitchOrganizationResponseDto {
  accessToken: string;
  organization: OrganizationResponseDto;
}
