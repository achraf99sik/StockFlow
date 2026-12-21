export interface AuthUserDto {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  emailVerified: boolean;
  createdAt: string;
}

export interface OrganizationMembershipDto {
  organizationId: string;
  memberId: string;
  roles: string[];
  permissions: string[];
}

export interface LoginResponseDto {
  accessToken: string;
  refreshToken?: string;
  accessExpiresIn: number;
  user: AuthUserDto;
  memberships: OrganizationMembershipDto[];
  organizationId?: string;
  memberId?: string;
  roles?: string[];
}

export interface RefreshSessionResponseDto {
  accessToken: string;
  refreshToken: string;
  accessExpiresIn: number;
}

export interface ActiveSessionDto {
  id: string;
  organizationId: string;
  deviceId: string | null;
  expiresAt: string;
  createdAt: string;
  lastUsedAt: string | null;
}
