import { Injectable } from '@nestjs/common';
import type { Prisma } from '@prisma/types/client.js';
import type {
  ProvisionedOrganizationRoles,
  RoleProvisioningPort,
  TransactionContext,
} from '@auth-rbac/domain/ports/role-provisioning.port.js';
import {
  DEFAULT_ROLE_PERMISSIONS,
  DEFAULT_SYSTEM_ROLES,
} from './rbac-catalog.js';

type PrismaTx = Prisma.TransactionClient;

function isPrismaTx(tx: TransactionContext): tx is PrismaTx {
  return (
    typeof tx === 'object' &&
    tx !== null &&
    'role' in tx &&
    'permission' in tx &&
    'rolePermission' in tx
  );
}

@Injectable()
export class PrismaRoleProvisioningAdapter implements RoleProvisioningPort {
  async provisionForOrganization(
    tx: TransactionContext,
    organizationId: string,
  ): Promise<ProvisionedOrganizationRoles> {
    if (!isPrismaTx(tx)) {
      throw new Error(
        'Expected a Prisma transaction client in RoleProvisioningPort',
      );
    }

    const createdRoles = await tx.role.createManyAndReturn({
      data: DEFAULT_SYSTEM_ROLES.map((role) => ({
        organizationId,
        key: role.key,
        name: role.name,
        description: role.description,
        isSystem: true,
      })),
      select: { id: true, key: true },
    });

    const roleIdByKey = new Map(
      createdRoles.map((role) => [role.key, role.id]),
    );
    const ownerRoleId = roleIdByKey.get('OWNER');
    if (!ownerRoleId) {
      throw new Error(
        'Default OWNER role missing during organization provisioning',
      );
    }

    const allKeys = Array.from(
      new Set(Object.values(DEFAULT_ROLE_PERMISSIONS).flat()),
    );
    const permissions = await tx.permission.findMany({
      where: { key: { in: allKeys } },
      select: { id: true, key: true },
    });
    const permissionIdByKey = new Map(permissions.map((p) => [p.key, p.id]));

    const rolePermissions: Array<{
      organizationId: string;
      roleId: string;
      permissionId: string;
    }> = [];

    for (const [roleKey, permKeys] of Object.entries(
      DEFAULT_ROLE_PERMISSIONS,
    )) {
      const roleId = roleIdByKey.get(
        roleKey as keyof typeof DEFAULT_ROLE_PERMISSIONS,
      );
      if (!roleId) continue;

      for (const permKey of permKeys) {
        const permissionId = permissionIdByKey.get(permKey);
        if (!permissionId) {
          throw new Error(
            `Missing seeded permission: ${permKey}. Run "pnpm --filter api db:seed" to apply the RBAC permission catalog.`,
          );
        }
        rolePermissions.push({
          organizationId,
          roleId,
          permissionId,
        });
      }
    }

    if (rolePermissions.length > 0) {
      await tx.rolePermission.createMany({
        data: rolePermissions,
        skipDuplicates: true,
      });
    }

    return { ownerRoleId };
  }
}
