import { describe, expect, it, vi } from 'vitest';
import { Prisma } from '@prisma/types/client.js';
import { CACHE_NAMESPACES } from '@shared/cache/cache.config.js';
import { PrismaCountingRepository } from './prisma-counting.repository.js';

const now = new Date('2026-01-01T00:00:00.000Z');

describe('PrismaCountingRepository caching', () => {
  it('invalidates stock and reporting caches after approving a count', async () => {
    const cache = {
      invalidateScope: vi.fn(async () => undefined),
    };
    const countedQuantity = new Prisma.Decimal('10');
    const session = {
      id: 'session-id',
      organizationId: 'organization-id',
      warehouseId: 'warehouse-id',
      createdByMemberId: 'member-id',
      completedByMemberId: null,
      approvedByMemberId: null,
      name: 'Cycle count',
      status: 'IN_PROGRESS' as const,
      startedAt: now,
      completedAt: null,
      approvedAt: null,
      cancelReason: null,
      createdAt: now,
      updatedAt: now,
      items: [
        {
          id: 'item-id',
          organizationId: 'organization-id',
          sessionId: 'session-id',
          productId: 'product-id',
          snapshotQuantity: new Prisma.Decimal('10'),
          createdAt: now,
          attempts: [
            {
              id: 'attempt-id',
              organizationId: 'organization-id',
              inventoryItemId: 'item-id',
              countedByMemberId: 'member-id',
              attemptNumber: 1,
              countedQuantity,
              notes: null,
              isAccepted: true,
              countedAt: now,
            },
          ],
        },
      ],
    };
    const tx = {
      inventorySession: {
        findFirst: vi.fn(async () => session),
        updateMany: vi.fn(async () => ({ count: 1 })),
        findUnique: vi.fn(async () => ({
          ...session,
          status: 'COMPLETED',
          completedByMemberId: 'member-id',
          approvedByMemberId: 'member-id',
          completedAt: now,
          approvedAt: now,
        })),
      },
    };
    const prisma = {
      $transaction: vi.fn(async (callback: (client: unknown) => unknown) =>
        callback(tx),
      ),
    };
    const repository = new PrismaCountingRepository(
      prisma as never,
      cache as never,
    );

    await repository.approveCount({
      organizationId: 'organization-id',
      sessionId: 'session-id',
      approvedByMemberId: 'member-id',
    });

    expect(cache.invalidateScope).toHaveBeenCalledWith(
      CACHE_NAMESPACES.INVENTORY,
      'organization-id',
    );
    expect(cache.invalidateScope).toHaveBeenCalledWith(
      CACHE_NAMESPACES.WAREHOUSE_STOCK,
      'organization-id',
    );
    expect(cache.invalidateScope).toHaveBeenCalledWith(
      CACHE_NAMESPACES.REPORTING,
      'organization-id',
    );
  });
});
