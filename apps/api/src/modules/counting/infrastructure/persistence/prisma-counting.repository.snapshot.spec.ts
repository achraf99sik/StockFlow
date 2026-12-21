import { describe, expect, it, vi } from 'vitest';
import { Prisma } from '@prisma/types/client.js';
import { PrismaCountingRepository } from './prisma-counting.repository.js';

describe('PrismaCountingRepository snapshot', () => {
  it('creates inventory items from warehouse stock balances', async () => {
    const createMany = vi.fn(async () => ({ count: 2 }));
    const tx = {
      warehouse: {
        findFirst: vi.fn(async () => ({ id: 'warehouse-id' })),
      },
      inventorySession: {
        create: vi.fn(async () => ({
          id: 'session-id',
        })),
        findUnique: vi.fn(async () => ({
          id: 'session-id',
          organizationId: 'organization-id',
          warehouseId: 'warehouse-id',
          createdByMemberId: 'member-id',
          completedByMemberId: null,
          approvedByMemberId: null,
          name: 'Count',
          status: 'IN_PROGRESS',
          startedAt: new Date(),
          completedAt: null,
          approvedAt: null,
          cancelReason: null,
          createdAt: new Date(),
          updatedAt: new Date(),
          items: [],
        })),
      },
      stockBalance: {
        findMany: vi.fn(async () => [
          {
            productId: 'product-a',
            quantity: new Prisma.Decimal('10.500'),
          },
          {
            productId: 'product-b',
            quantity: new Prisma.Decimal('2'),
          },
        ]),
      },
      inventoryItem: { createMany },
    };
    const prisma = {
      $transaction: vi.fn(async (callback) => callback(tx)),
    };
    const repository = new PrismaCountingRepository(prisma as never);

    await repository.startCount({
      organizationId: 'organization-id',
      warehouseId: 'warehouse-id',
      createdByMemberId: 'member-id',
      name: 'Count',
    });

    expect(createMany).toHaveBeenCalledWith({
      data: [
        expect.objectContaining({
          organizationId: 'organization-id',
          sessionId: 'session-id',
          productId: 'product-a',
          snapshotQuantity: new Prisma.Decimal('10.500'),
        }),
        expect.objectContaining({
          organizationId: 'organization-id',
          sessionId: 'session-id',
          productId: 'product-b',
          snapshotQuantity: new Prisma.Decimal('2'),
        }),
      ],
    });
  });
});
