import { describe, expect, it, vi } from 'vitest';
import { Prisma } from '@prisma/types/client.js';
import { PrismaCountingRepository } from './prisma-counting.repository.js';

describe('PrismaCountingRepository resume', () => {
  it('persists an accepted attempt and returns it when the session is reopened', async () => {
    const attemptRow = {
      id: 'attempt-id',
      organizationId: 'organization-id',
      inventoryItemId: 'item-id',
      countedByMemberId: 'member-id',
      attemptNumber: 3,
      countedQuantity: new Prisma.Decimal('12.500'),
      notes: null,
      isAccepted: true,
      countedAt: new Date(),
    };
    const tx = {
      inventoryItem: {
        findFirst: vi.fn(async () => ({ id: 'item-id' })),
      },
      inventoryCountAttempt: {
        findFirst: vi.fn(async () => ({ attemptNumber: 2 })),
        updateMany: vi.fn(async () => ({ count: 1 })),
        create: vi.fn(async () => attemptRow),
      },
    };
    const prisma = {
      $transaction: vi.fn(async (callback) => callback(tx)),
      inventorySession: {
        findFirst: vi.fn(async () => ({
          id: 'session-id',
          organizationId: 'organization-id',
          warehouseId: 'warehouse-id',
          createdByMemberId: 'creator-id',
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
          items: [
            {
              id: 'item-id',
              organizationId: 'organization-id',
              sessionId: 'session-id',
              productId: 'product-id',
              snapshotQuantity: new Prisma.Decimal('10'),
              createdAt: new Date(),
              attempts: [attemptRow],
            },
          ],
        })),
      },
    };
    const repository = new PrismaCountingRepository(prisma as never);

    const attempt = await repository.recordAttempt({
      organizationId: 'organization-id',
      sessionId: 'session-id',
      itemId: 'item-id',
      countedByMemberId: 'member-id',
      countedQuantity: '12.500',
    });
    const session = await repository.findSessionById(
      'organization-id',
      'session-id',
    );

    expect(attempt.attemptNumber).toBe(3);
    expect(attempt.isAccepted).toBe(true);
    expect(session?.items[0].attempts[0].countedQuantity).toBe('12.5');
  });
});
