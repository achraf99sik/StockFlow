import { describe, expect, it, vi } from 'vitest';
import { PrismaAuthRbacRepository } from './prisma-auth-rbac.repository.js';

describe('PrismaAuthRbacRepository validation', () => {
  it('reports missing members or roles when assigning roles', async () => {
    const prisma = {
      organizationMember: { findFirst: vi.fn(async () => null) },
      role: { findFirst: vi.fn(async () => ({ id: 'role-id' })) },
      memberRole: { createMany: vi.fn() },
    };
    const repository = new PrismaAuthRbacRepository(prisma as never);

    await expect(
      repository.assignRoleToMember('organization-id', 'member-id', 'role-id'),
    ).rejects.toMatchObject({
      code: 'AUTH_ROLE_OR_MEMBER_NOT_FOUND',
      details: { memberId: 'member-id', roleId: 'role-id' },
    });
  });

  it('validates role permission updates', async () => {
    const prisma = {
      $transaction: vi.fn(async (callback: (tx: unknown) => unknown) =>
        callback(prisma),
      ),
      role: {
        findFirst: vi.fn(async (): Promise<{ id: string } | null> => null),
      },
      permission: {
        findMany: vi.fn(
          async (): Promise<Array<{ id: string; key: string }>> => [],
        ),
      },
      rolePermission: { deleteMany: vi.fn(), createMany: vi.fn() },
    };
    const repository = new PrismaAuthRbacRepository(prisma as never);

    await expect(
      repository.setRolePermissions('organization-id', 'role-id', []),
    ).rejects.toMatchObject({ code: 'AUTH_PERMISSION_KEYS_REQUIRED' });

    await expect(
      repository.setRolePermissions('organization-id', 'role-id', [
        'catalog.read',
      ]),
    ).rejects.toMatchObject({
      code: 'AUTH_ROLE_NOT_FOUND',
      details: { roleId: 'role-id' },
    });

    prisma.role.findFirst.mockResolvedValue({ id: 'role-id' });
    prisma.permission.findMany.mockResolvedValue([
      { id: 'permission-id', key: 'catalog.read' },
    ]);
    await expect(
      repository.setRolePermissions('organization-id', 'role-id', [
        'catalog.read',
        'missing.one',
        'missing.two',
      ]),
    ).rejects.toMatchObject({
      code: 'AUTH_PERMISSION_NOT_FOUND',
      details: { missingKeys: ['missing.one', 'missing.two'] },
    });
  });

  it('reports missing members when suspending', async () => {
    const prisma = {
      $transaction: vi.fn(async (callback: (tx: unknown) => unknown) =>
        callback({ organizationMember: { findFirst: vi.fn(async () => null) } }),
      ),
    };
    const repository = new PrismaAuthRbacRepository(prisma as never);

    await expect(
      repository.suspendMember('organization-id', 'member-id'),
    ).rejects.toMatchObject({
      code: 'AUTH_MEMBER_NOT_FOUND',
      details: { memberId: 'member-id' },
    });
  });
});
