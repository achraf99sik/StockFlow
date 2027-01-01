import { describe, expect, it, vi } from 'vitest';
import { Prisma } from '@prisma/types/client.js';
import { CACHE_NAMESPACES } from '@shared/cache/cache.config.js';
import { PrismaInventoryRepository } from './prisma-inventory.repository.js';

const PRODUCT_ID = '123e4567-e89b-42d3-a456-426614174001';
const WAREHOUSE_ID = '123e4567-e89b-42d3-a456-426614174002';
const now = new Date('2026-01-01T00:00:00.000Z');

function createCache() {
  return {
    getOrSet: vi.fn(
      async <T>(options: { loader: () => Promise<T> }): Promise<T> =>
        options.loader(),
    ),
    invalidateScope: vi.fn(async () => undefined),
  };
}

describe('PrismaInventoryRepository caching', () => {
  it('caches low-stock reads in the organization inventory scope', async () => {
    const cache = createCache();
    const prisma = {
      stockBalance: {
        findMany: vi.fn(async () => []),
      },
    };
    const repository = new PrismaInventoryRepository(
      prisma as never,
      cache as never,
    );

    await repository.listLowStock('organization-id');

    expect(cache.getOrSet).toHaveBeenCalledWith(
      expect.objectContaining({
        key: 'inventory:organization-id:low-stock',
        ttlSeconds: expect.any(Number),
        scope: {
          namespace: CACHE_NAMESPACES.INVENTORY,
          organizationId: 'organization-id',
        },
      }),
    );
  });

  it('invalidates stock and reporting caches after posting a movement', async () => {
    const cache = createCache();
    const tx = {
      stockMovement: {
        findUnique: vi.fn(async () => ({
          id: 'movement-id',
          organizationId: 'organization-id',
          createdByMemberId: 'member-id',
          inventorySessionId: null,
          reversalOfId: null,
          reversedBy: null,
          type: 'ISSUE',
          reasonCode: null,
          reversalReason: null,
          reference: null,
          notes: null,
          idempotencyKey: 'key-1',
          occurredAt: now,
          createdAt: now,
          entries: [
            {
              id: 'entry-id',
              organizationId: 'organization-id',
              movementId: 'movement-id',
              productId: PRODUCT_ID,
              warehouseId: WAREHOUSE_ID,
              delta: new Prisma.Decimal('-5'),
              balanceAfter: new Prisma.Decimal('0'),
              createdAt: now,
            },
          ],
        })),
      },
    };
    const prisma = {
      $transaction: vi.fn(async (callback: (client: unknown) => unknown) =>
        callback(tx),
      ),
    };
    const repository = new PrismaInventoryRepository(
      prisma as never,
      cache as never,
    );

    await repository.postMovement({
      organizationId: 'organization-id',
      createdByMemberId: 'member-id',
      type: 'ISSUE',
      idempotencyKey: 'key-1',
      entries: [
        { productId: PRODUCT_ID, warehouseId: WAREHOUSE_ID, delta: '-5' },
      ],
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
