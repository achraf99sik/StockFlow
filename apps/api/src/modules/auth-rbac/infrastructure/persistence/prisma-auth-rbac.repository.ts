import { Inject, Injectable, Optional } from '@nestjs/common';
import {
  type AuthRbacRepositoryPort,
  type AuthUserRecord,
  type AuthUserWithPasswordRecord,
  type ActiveRefreshSessionRecord,
  type AcceptedInvitationRecord,
  type CreateRefreshSessionInput,
  type CreateAuthUserInput,
  type InvitationRecord,
  type MemberAuthorizationRecord,
  type OrganizationMemberSummaryRecord,
  type OrganizationMembershipRecord,
  type OrganizationRoleSummaryRecord,
  type RefreshSessionRecord,
  type RotateRefreshSessionInput,
} from '@auth-rbac/domain/ports/auth-rbac.repository.port.js';
import { mapPrismaError } from '@shared/prisma/prisma-error.mapper.js';
import { PrismaService } from '@prisma/prisma.service.js';
import { CacheService } from '@shared/cache/cache.service.js';
import { CACHE_NAMESPACES, cacheTtl } from '@shared/cache/cache.config.js';
import { EmailAlreadyExistsError } from '@auth-rbac/domain/errors/email-already-exists.error.js';
import {
  AuthInvitationAlreadyAcceptedError,
  AuthInvitationInvalidError,
  AuthMemberNotFoundError,
  AuthPasswordResetInvalidError,
  AuthPermissionKeysRequiredError,
  AuthPermissionNotFoundError,
  AuthRoleNotFoundError,
  AuthRoleOrMemberNotFoundError,
  AuthSessionNotFoundError,
} from '@auth-rbac/domain/errors/index.js';

interface PrismaUniqueErrorLike {
  code?: string;
  meta?: { target?: unknown; modelName?: string };
}

function isEmailUniqueConflict(err: unknown): boolean {
  const e = err as PrismaUniqueErrorLike | null;
  if (e?.code !== 'P2002') return false;

  const target = Array.isArray(e.meta?.target)
    ? e.meta.target.join(',')
    : typeof e.meta?.target === 'string'
      ? e.meta.target
      : JSON.stringify(e.meta?.target ?? '');

  return target.includes('email');
}

function mapMembership(row: {
  organizationId: string;
  id: string;
  roles: Array<{
    role: {
      key: string;
      permissions: Array<{ permission: { key: string } }>;
    };
  }>;
}): OrganizationMembershipRecord {
  return {
    organizationId: row.organizationId,
    memberId: row.id,
    roles: row.roles.map((memberRole) => memberRole.role.key),
    permissions: Array.from(
      new Set(
        row.roles.flatMap((memberRole) =>
          memberRole.role.permissions.map(
            (rolePermission) => rolePermission.permission.key,
          ),
        ),
      ),
    ),
  };
}

@Injectable()
export class PrismaAuthRbacRepository implements AuthRbacRepositoryPort {
  constructor(
    @Inject(PrismaService) private readonly prisma: PrismaService,
    @Optional() private readonly cache?: CacheService,
  ) {}

  async existsUserByEmail(email: string): Promise<boolean> {
    const existing = await this.prisma.user.findUnique({
      where: { email },
      select: { id: true },
    });
    return existing !== null;
  }

  async createUser(input: CreateAuthUserInput): Promise<AuthUserRecord> {
    try {
      return await this.prisma.user.create({
        data: {
          email: input.email,
          passwordHash: input.passwordHash,
          firstName: input.firstName,
          lastName: input.lastName,
        },
        select: {
          id: true,
          email: true,
          firstName: true,
          lastName: true,
          emailVerifiedAt: true,
          isActive: true,
          createdAt: true,
        },
      });
    } catch (err) {
      if (isEmailUniqueConflict(err)) {
        throw new EmailAlreadyExistsError(input.email);
      }
      const mapped = mapPrismaError(err);
      if (mapped) throw mapped;
      throw err;
    }
  }

  async findUserForLogin(
    email: string,
  ): Promise<AuthUserWithPasswordRecord | null> {
    return this.prisma.user.findUnique({
      where: { email },
      select: {
        id: true,
        email: true,
        passwordHash: true,
        firstName: true,
        lastName: true,
        emailVerifiedAt: true,
        isActive: true,
        createdAt: true,
      },
    });
  }

  async findUserByEmail(email: string): Promise<AuthUserRecord | null> {
    return this.prisma.user.findUnique({
      where: { email },
      select: {
        id: true,
        email: true,
        firstName: true,
        lastName: true,
        emailVerifiedAt: true,
        isActive: true,
        createdAt: true,
      },
    });
  }

  async findActiveMembershipsForUser(
    userId: string,
  ): Promise<OrganizationMembershipRecord[]> {
    const rows = await this.prisma.organizationMember.findMany({
      where: {
        userId,
        status: 'ACTIVE',
        deletedAt: null,
        organization: { deletedAt: null },
      },
      include: {
        roles: {
          include: {
            role: {
              include: {
                permissions: {
                  include: { permission: true },
                },
              },
            },
          },
        },
      },
      orderBy: { joinedAt: 'asc' },
    });

    return rows.map(mapMembership);
  }

  async findActiveMembership(
    userId: string,
    organizationId: string,
  ): Promise<OrganizationMembershipRecord | null> {
    const row = await this.prisma.organizationMember.findFirst({
      where: {
        userId,
        organizationId,
        status: 'ACTIVE',
        deletedAt: null,
        organization: { deletedAt: null },
      },
      include: {
        roles: {
          include: {
            role: {
              include: {
                permissions: {
                  include: { permission: true },
                },
              },
            },
          },
        },
      },
    });

    return row ? mapMembership(row) : null;
  }

  async generateRefreshSessionId(): Promise<string> {
    const rows = await this.prisma.$queryRaw<Array<{ id: string }>>`
      SELECT gen_random_uuid()::text AS id
    `;
    const id = rows[0]?.id;
    if (!id) {
      throw new Error('PostgreSQL did not return a generated UUID.');
    }
    return id;
  }

  async createRefreshSession(input: CreateRefreshSessionInput): Promise<void> {
    await this.prisma.refreshSession.create({
      data: {
        id: input.id,
        organizationId: input.organizationId,
        userId: input.userId,
        deviceId: input.deviceId,
        tokenHash: input.tokenHash,
        expiresAt: input.expiresAt,
      },
    });
  }

  async findRefreshSessionById(
    sessionId: string,
  ): Promise<RefreshSessionRecord | null> {
    return this.prisma.refreshSession.findUnique({
      where: { id: sessionId },
    });
  }

  async rotateRefreshSession(input: RotateRefreshSessionInput): Promise<void> {
    await this.prisma.$transaction(async (tx) => {
      const previous = await tx.refreshSession.findUnique({
        where: { id: input.previousSessionId },
        select: {
          id: true,
          organizationId: true,
          userId: true,
          revokedAt: true,
          replacedById: true,
          expiresAt: true,
        },
      });

      if (
        !previous ||
        previous.organizationId !== input.organizationId ||
        previous.userId !== input.userId ||
        previous.revokedAt !== null ||
        previous.replacedById !== null ||
        previous.expiresAt <= new Date()
      ) {
        throw new AuthSessionNotFoundError();
      }

      await tx.refreshSession.create({
        data: {
          id: input.nextSessionId,
          organizationId: input.organizationId,
          userId: input.userId,
          deviceId: input.deviceId,
          tokenHash: input.tokenHash,
          expiresAt: input.expiresAt,
        },
      });

      const rotated = await tx.refreshSession.updateMany({
        where: {
          id: input.previousSessionId,
          organizationId: input.organizationId,
          userId: input.userId,
          revokedAt: null,
          replacedById: null,
          expiresAt: { gt: new Date() },
        },
        data: {
          revokedAt: new Date(),
          replacedById: input.nextSessionId,
          lastUsedAt: new Date(),
        },
      });
      if (rotated.count !== 1) {
        throw new AuthSessionNotFoundError();
      }
    });
  }

  async revokeRefreshSession(sessionId: string, userId: string): Promise<void> {
    await this.prisma.refreshSession.updateMany({
      where: { id: sessionId, userId, revokedAt: null },
      data: { revokedAt: new Date() },
    });
  }

  async listActiveRefreshSessions(
    userId: string,
  ): Promise<ActiveRefreshSessionRecord[]> {
    const rows = await this.prisma.refreshSession.findMany({
      where: {
        userId,
        revokedAt: null,
        replacedById: null,
        expiresAt: { gt: new Date() },
      },
      select: {
        id: true,
        organizationId: true,
        organization: { select: { name: true } },
        deviceId: true,
        device: { select: { name: true } },
        expiresAt: true,
        createdAt: true,
        lastUsedAt: true,
      },
      orderBy: { createdAt: 'desc' },
    });

    return rows.map((row) => ({
      id: row.id,
      organizationId: row.organizationId,
      organizationName: row.organization.name,
      deviceId: row.deviceId,
      deviceName: row.device?.name ?? null,
      expiresAt: row.expiresAt,
      createdAt: row.createdAt,
      lastUsedAt: row.lastUsedAt,
    }));
  }

  async createPasswordResetToken(
    userId: string,
    tokenHash: string,
    expiresAt: Date,
  ): Promise<void> {
    await this.prisma.passwordResetToken.create({
      data: { userId, tokenHash, expiresAt },
    });
  }

  async resetPasswordWithToken(
    tokenHash: string,
    passwordHash: string,
  ): Promise<void> {
    await this.prisma.$transaction(async (tx) => {
      const resetToken = await tx.passwordResetToken.findUnique({
        where: { tokenHash },
        select: { id: true, userId: true, expiresAt: true, usedAt: true },
      });

      if (
        !resetToken ||
        resetToken.usedAt !== null ||
        resetToken.expiresAt <= new Date()
      ) {
        throw new AuthPasswordResetInvalidError();
      }

      await tx.user.update({
        where: { id: resetToken.userId },
        data: { passwordHash },
      });
      const consumed = await tx.passwordResetToken.updateMany({
        where: {
          id: resetToken.id,
          usedAt: null,
          expiresAt: { gt: new Date() },
        },
        data: { usedAt: new Date() },
      });
      if (consumed.count !== 1) {
        throw new AuthPasswordResetInvalidError();
      }
      await tx.refreshSession.updateMany({
        where: { userId: resetToken.userId, revokedAt: null },
        data: { revokedAt: new Date() },
      });
    });
  }

  async findInvitationByTokenHash(
    tokenHash: string,
  ): Promise<InvitationRecord | null> {
    return this.prisma.invitation.findUnique({
      where: { tokenHash },
      select: {
        id: true,
        organizationId: true,
        email: true,
        roleId: true,
        expiresAt: true,
        acceptedAt: true,
        revokedAt: true,
      },
    });
  }

  async acceptInvitation(
    tokenHash: string,
    userId: string,
  ): Promise<AcceptedInvitationRecord> {
    const result = await this.prisma.$transaction(async (tx) => {
      const invitation = await tx.invitation.findUnique({
        where: { tokenHash },
        select: {
          id: true,
          organizationId: true,
          email: true,
          roleId: true,
          expiresAt: true,
          acceptedAt: true,
          revokedAt: true,
        },
      });

      if (!invitation || invitation.revokedAt !== null) {
        throw new AuthInvitationInvalidError();
      }
      if (invitation.acceptedAt !== null) {
        throw new AuthInvitationAlreadyAcceptedError();
      }
      if (invitation.expiresAt <= new Date()) {
        throw new AuthInvitationInvalidError();
      }

      const user = await tx.user.findUnique({
        where: { id: userId },
        select: { email: true },
      });
      if (
        !user ||
        user.email.toLowerCase() !== invitation.email.trim().toLowerCase()
      ) {
        throw new AuthInvitationInvalidError();
      }

      const now = new Date();
      const member = await tx.organizationMember.upsert({
        where: {
          organizationId_userId: {
            organizationId: invitation.organizationId,
            userId,
          },
        },
        create: {
          organizationId: invitation.organizationId,
          userId,
          status: 'ACTIVE',
          joinedAt: now,
          createdAt: now,
          updatedAt: now,
        },
        update: {
          status: 'ACTIVE',
          deletedAt: null,
          updatedAt: now,
        },
        select: { id: true },
      });

      if (invitation.roleId) {
        await tx.memberRole.createMany({
          data: {
            organizationId: invitation.organizationId,
            memberId: member.id,
            roleId: invitation.roleId,
          },
          skipDuplicates: true,
        });
      }

      const accepted = await tx.invitation.updateMany({
        where: {
          id: invitation.id,
          acceptedAt: null,
          revokedAt: null,
          expiresAt: { gt: new Date() },
        },
        data: { acceptedAt: now },
      });
      if (accepted.count !== 1) {
        throw new AuthInvitationInvalidError();
      }

      const membership = await tx.organizationMember.findFirst({
        where: {
          id: member.id,
          organizationId: invitation.organizationId,
          status: 'ACTIVE',
        },
        include: {
          organization: { select: { name: true } },
          user: { select: { firstName: true, lastName: true } },
          roles: {
            include: {
              role: {
                include: {
                  permissions: {
                    include: { permission: true },
                  },
                },
              },
            },
          },
        },
      });

      if (!membership) {
        throw new AuthInvitationInvalidError();
      }
      return {
        ...mapMembership(membership),
        organizationName: membership.organization.name,
        memberName:
          `${membership.user.firstName} ${membership.user.lastName}`.trim(),
      };
    });
    await this.invalidateAuthzScope(result.organizationId);
    return result;
  }

  async getMemberAuthorization(
    organizationId: string,
    memberId: string,
  ): Promise<MemberAuthorizationRecord | null> {
    const load = async (): Promise<MemberAuthorizationRecord | null> => {
      const row = await this.prisma.organizationMember.findFirst({
        where: {
          id: memberId,
          organizationId,
          deletedAt: null,
        },
        include: {
          roles: {
            include: {
              role: {
                include: {
                  permissions: {
                    include: { permission: true },
                  },
                },
              },
            },
          },
        },
      });

      if (!row) return null;
      return {
        ...mapMembership(row),
        userId: row.userId,
        status: row.status,
      };
    };

    if (!this.cache) return load();
    return this.cache.getOrSet({
      key: `authz:${organizationId}:${memberId}`,
      ttlSeconds: cacheTtl.authz(),
      scope: { namespace: CACHE_NAMESPACES.AUTHZ, organizationId },
      loader: load,
    });
  }

  async listOrganizationMembers(
    organizationId: string,
  ): Promise<OrganizationMemberSummaryRecord[]> {
    const rows = await this.prisma.organizationMember.findMany({
      where: { organizationId, deletedAt: null },
      include: {
        user: {
          select: { email: true, firstName: true, lastName: true },
        },
        roles: {
          include: { role: { select: { key: true } } },
        },
      },
      orderBy: { joinedAt: 'asc' },
    });

    return rows.map((row) => ({
      id: row.id,
      email: row.user.email,
      firstName: row.user.firstName,
      lastName: row.user.lastName,
      status: row.status,
      roles: row.roles.map((memberRole) => memberRole.role.key),
    }));
  }

  async listOrganizationRoles(
    organizationId: string,
  ): Promise<OrganizationRoleSummaryRecord[]> {
    const rows = await this.prisma.role.findMany({
      where: { organizationId },
      include: {
        permissions: {
          include: { permission: { select: { key: true } } },
        },
      },
      orderBy: { name: 'asc' },
    });

    return rows.map((row) => ({
      id: row.id,
      key: row.key,
      name: row.name,
      description: row.description,
      permissions: row.permissions.map(
        (rolePermission) => rolePermission.permission.key,
      ),
    }));
  }

  async assignRoleToMember(
    organizationId: string,
    memberId: string,
    roleId: string,
  ): Promise<void> {
    const [member, role] = await Promise.all([
      this.prisma.organizationMember.findFirst({
        where: { id: memberId, organizationId, deletedAt: null },
        select: { id: true },
      }),
      this.prisma.role.findFirst({
        where: { id: roleId, organizationId },
        select: { id: true },
      }),
    ]);

    if (!member || !role) {
      throw new AuthRoleOrMemberNotFoundError({ memberId, roleId });
    }

    await this.prisma.memberRole.createMany({
      data: { organizationId, memberId, roleId },
      skipDuplicates: true,
    });
    await this.invalidateAuthzScope(organizationId);
  }

  async setRolePermissions(
    organizationId: string,
    roleId: string,
    permissionKeys: string[],
  ): Promise<void> {
    if (permissionKeys.length === 0) {
      throw new AuthPermissionKeysRequiredError();
    }

    await this.prisma.$transaction(async (tx) => {
      const role = await tx.role.findFirst({
        where: { id: roleId, organizationId },
        select: { id: true },
      });
      if (!role) {
        throw new AuthRoleNotFoundError(roleId);
      }

      const permissions = await tx.permission.findMany({
        where: { key: { in: permissionKeys } },
        select: { id: true, key: true },
      });
      const foundKeys = new Set(permissions.map((permission) => permission.key));
      if (permissions.length !== new Set(permissionKeys).size) {
        const missingKeys = [
          ...new Set(permissionKeys.filter((key) => !foundKeys.has(key))),
        ];
        throw new AuthPermissionNotFoundError(missingKeys);
      }

      await tx.rolePermission.deleteMany({
        where: { organizationId, roleId },
      });
      await tx.rolePermission.createMany({
        data: permissions.map((permission) => ({
          organizationId,
          roleId,
          permissionId: permission.id,
        })),
      });
    });
    await this.invalidateAuthzScope(organizationId);
  }

  async suspendMember(organizationId: string, memberId: string): Promise<void> {
    await this.prisma.$transaction(async (tx) => {
      const member = await tx.organizationMember.findFirst({
        where: { id: memberId, organizationId, deletedAt: null },
        select: { userId: true },
      });
      if (!member) {
        throw new AuthMemberNotFoundError(memberId);
      }

      await tx.organizationMember.update({
        where: {
          id_organizationId: { id: memberId, organizationId },
        },
        data: { status: 'SUSPENDED', updatedAt: new Date() },
      });
      await tx.refreshSession.updateMany({
        where: {
          userId: member.userId,
          organizationId,
          revokedAt: null,
        },
        data: { revokedAt: new Date() },
      });
    });
    await this.invalidateAuthzScope(organizationId);
  }

  private async invalidateAuthzScope(organizationId: string): Promise<void> {
    await this.cache?.invalidateScope(CACHE_NAMESPACES.AUTHZ, organizationId);
  }
}
