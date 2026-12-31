export const AUTH_RBAC_REPOSITORY_PORT = Symbol('AUTH_RBAC_REPOSITORY_PORT');

export interface CreateAuthUserInput {
  email: string;
  passwordHash: string;
  firstName: string;
  lastName: string;
}

export interface AuthUserRecord {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  emailVerifiedAt: Date | null;
  isActive: boolean;
  createdAt: Date;
}

export interface AuthUserWithPasswordRecord extends AuthUserRecord {
  passwordHash: string;
}

export interface OrganizationMembershipRecord {
  organizationId: string;
  memberId: string;
  roles: string[];
  permissions: string[];
}

export interface AcceptedInvitationRecord extends OrganizationMembershipRecord {
  organizationName: string;
  memberName: string;
}

export interface MemberAuthorizationRecord extends OrganizationMembershipRecord {
  userId: string;
  status: 'ACTIVE' | 'INVITED' | 'SUSPENDED';
}

export interface OrganizationMemberSummaryRecord {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  status: 'ACTIVE' | 'INVITED' | 'SUSPENDED';
  roles: string[];
}

export interface OrganizationRoleSummaryRecord {
  id: string;
  key: string;
  name: string;
  description: string | null;
  permissions: string[];
}

export interface RefreshSessionRecord {
  id: string;
  organizationId: string;
  userId: string;
  deviceId: string | null;
  tokenHash: string;
  expiresAt: Date;
  revokedAt: Date | null;
  replacedById: string | null;
  createdAt: Date;
  lastUsedAt: Date | null;
}

export interface ActiveRefreshSessionRecord {
  id: string;
  organizationId: string;
  organizationName: string;
  deviceId: string | null;
  deviceName: string | null;
  expiresAt: Date;
  createdAt: Date;
  lastUsedAt: Date | null;
}

export interface CreateRefreshSessionInput {
  id: string;
  organizationId: string;
  userId: string;
  deviceId?: string;
  tokenHash: string;
  expiresAt: Date;
}

export interface RotateRefreshSessionInput {
  previousSessionId: string;
  nextSessionId: string;
  organizationId: string;
  userId: string;
  deviceId?: string;
  tokenHash: string;
  expiresAt: Date;
}

export interface InvitationRecord {
  id: string;
  organizationId: string;
  email: string;
  roleId: string | null;
  expiresAt: Date;
  acceptedAt: Date | null;
  revokedAt: Date | null;
}

export interface AuthRbacRepositoryPort {
  existsUserByEmail(email: string): Promise<boolean>;
  createUser(input: CreateAuthUserInput): Promise<AuthUserRecord>;
  findUserForLogin(email: string): Promise<AuthUserWithPasswordRecord | null>;
  findUserByEmail(email: string): Promise<AuthUserRecord | null>;
  findActiveMembershipsForUser(
    userId: string,
  ): Promise<OrganizationMembershipRecord[]>;
  findActiveMembership(
    userId: string,
    organizationId: string,
  ): Promise<OrganizationMembershipRecord | null>;
  generateRefreshSessionId(): Promise<string>;
  createRefreshSession(input: CreateRefreshSessionInput): Promise<void>;
  findRefreshSessionById(
    sessionId: string,
  ): Promise<RefreshSessionRecord | null>;
  rotateRefreshSession(input: RotateRefreshSessionInput): Promise<void>;
  revokeRefreshSession(sessionId: string, userId: string): Promise<void>;
  listActiveRefreshSessions(
    userId: string,
  ): Promise<ActiveRefreshSessionRecord[]>;
  createPasswordResetToken(
    userId: string,
    tokenHash: string,
    expiresAt: Date,
  ): Promise<void>;
  resetPasswordWithToken(
    tokenHash: string,
    passwordHash: string,
  ): Promise<void>;
  findInvitationByTokenHash(
    tokenHash: string,
  ): Promise<InvitationRecord | null>;
  acceptInvitation(
    tokenHash: string,
    userId: string,
  ): Promise<AcceptedInvitationRecord>;
  getMemberAuthorization(
    organizationId: string,
    memberId: string,
  ): Promise<MemberAuthorizationRecord | null>;
  listOrganizationMembers(
    organizationId: string,
  ): Promise<OrganizationMemberSummaryRecord[]>;
  listOrganizationRoles(
    organizationId: string,
  ): Promise<OrganizationRoleSummaryRecord[]>;
  assignRoleToMember(
    organizationId: string,
    memberId: string,
    roleId: string,
  ): Promise<void>;
  setRolePermissions(
    organizationId: string,
    roleId: string,
    permissionKeys: string[],
  ): Promise<void>;
  suspendMember(organizationId: string, memberId: string): Promise<void>;
}
