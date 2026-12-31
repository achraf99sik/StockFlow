import { describe, expect, it, vi } from 'vitest';
import { Prisma } from '@prisma/types/client.js';
import { PrismaCountingRepository } from './prisma-counting.repository.js';

const ORGANIZATION_ID = 'organization-id';
const SESSION_ID = 'session-id';
const ITEM_ID = 'item-id';
const WAREHOUSE_ID = 'warehouse-id';
const PRODUCT_ID = 'product-id';

function sessionRow(
  overrides: {
    status?: 'IN_PROGRESS' | 'COMPLETED' | 'CANCELLED';
    items?: Array<{
      id: string;
      productId: string;
      snapshotQuantity: Prisma.Decimal;
      attempts: Array<{
        id: string;
        organizationId: string;
        inventoryItemId: string;
        countedByMemberId: string;
        attemptNumber: number;
        countedQuantity: Prisma.Decimal;
        notes: null;
        isAccepted: boolean;
        countedAt: Date;
      }>;
    }>;
  } = {},
) {
  return {
    id: SESSION_ID,
    organizationId: ORGANIZATION_ID,
    warehouseId: WAREHOUSE_ID,
    createdByMemberId: 'member-id',
    completedByMemberId: null,
    approvedByMemberId: null,
    name: 'Count',
    status: overrides.status ?? 'IN_PROGRESS',
    startedAt: new Date(),
    completedAt: null,
    approvedAt: null,
    cancelReason: null,
    createdAt: new Date(),
    updatedAt: new Date(),
    items: overrides.items ?? [],
  };
}

function countedItem(counted: string, snapshot = '5') {
  return {
    id: ITEM_ID,
    productId: PRODUCT_ID,
    snapshotQuantity: new Prisma.Decimal(snapshot),
    attempts: [
      {
        id: 'attempt-id',
        organizationId: ORGANIZATION_ID,
        inventoryItemId: ITEM_ID,
        countedByMemberId: 'member-id',
        attemptNumber: 1,
        countedQuantity: new Prisma.Decimal(counted),
        notes: null,
        isAccepted: true,
        countedAt: new Date(),
      },
    ],
  };
}

function createRepository(tx: unknown) {
  const prisma = {
    $transaction: vi.fn(async (callback: (client: unknown) => unknown) =>
      callback(tx),
    ),
    inventorySession: {
      findFirst: vi.fn(),
      updateMany: vi.fn(),
    },
  };
  return {
    repository: new PrismaCountingRepository(prisma as never),
    prisma,
  };
}

describe('PrismaCountingRepository validation', () => {
  it('reports missing sessions, state conflicts, and missing items when recording', async () => {
    const tx = {
      inventoryItem: { findFirst: vi.fn(async () => null) },
      inventorySession: {
        findFirst: vi.fn(
          async (): Promise<{ status: string } | null> => null,
        ),
      },
    };
    const { repository } = createRepository(tx);
    await expect(
      repository.recordAttempt({
        organizationId: ORGANIZATION_ID,
        sessionId: SESSION_ID,
        itemId: ITEM_ID,
        countedByMemberId: 'member-id',
        countedQuantity: '2',
      }),
    ).rejects.toMatchObject({
      code: 'COUNTING_INVENTORY_SESSION_NOT_FOUND',
      details: { sessionId: SESSION_ID },
    });

    tx.inventorySession.findFirst.mockResolvedValue({ status: 'COMPLETED' });
    await expect(
      repository.recordAttempt({
        organizationId: ORGANIZATION_ID,
        sessionId: SESSION_ID,
        itemId: ITEM_ID,
        countedByMemberId: 'member-id',
        countedQuantity: '2',
      }),
    ).rejects.toMatchObject({
      code: 'COUNTING_SESSION_STATE_CONFLICT',
      details: { sessionId: SESSION_ID, action: 'record', status: 'COMPLETED' },
    });

    tx.inventorySession.findFirst.mockResolvedValue({ status: 'IN_PROGRESS' });
    await expect(
      repository.recordAttempt({
        organizationId: ORGANIZATION_ID,
        sessionId: SESSION_ID,
        itemId: ITEM_ID,
        countedByMemberId: 'member-id',
        countedQuantity: '2',
      }),
    ).rejects.toMatchObject({
      code: 'COUNTING_ACTIVE_COUNT_ITEM_NOT_FOUND',
      details: { sessionId: SESSION_ID, itemId: ITEM_ID },
    });
  });

  it('reports missing sessions and state conflicts when approving', async () => {
    const tx = {
      inventorySession: {
        findFirst: vi.fn(
          async (): Promise<{ status: string } | null> => null,
        ),
      },
    };
    const { repository } = createRepository(tx);
    await expect(
      repository.approveCount({
        organizationId: ORGANIZATION_ID,
        sessionId: SESSION_ID,
        approvedByMemberId: 'member-id',
      }),
    ).rejects.toMatchObject({
      code: 'COUNTING_INVENTORY_SESSION_NOT_FOUND',
    });

    tx.inventorySession.findFirst
      .mockResolvedValueOnce(null)
      .mockResolvedValueOnce({ status: 'CANCELLED' });
    await expect(
      repository.approveCount({
        organizationId: ORGANIZATION_ID,
        sessionId: SESSION_ID,
        approvedByMemberId: 'member-id',
      }),
    ).rejects.toMatchObject({
      code: 'COUNTING_SESSION_STATE_CONFLICT',
      details: { action: 'approve', status: 'CANCELLED' },
    });
  });

  it('requires at least one counted item before approval', async () => {
    const tx = {
      inventorySession: {
        findFirst: vi.fn(
          async (): Promise<ReturnType<typeof sessionRow> | null> =>
            sessionRow({ items: [] }),
        ),
      },
    };
    const { repository } = createRepository(tx);
    await expect(
      repository.approveCount({
        organizationId: ORGANIZATION_ID,
        sessionId: SESSION_ID,
        approvedByMemberId: 'member-id',
      }),
    ).rejects.toMatchObject({
      code: 'COUNTING_NO_COUNTED_ITEMS',
      details: { sessionId: SESSION_ID },
    });
  });

  it('rejects count adjustments that would make stock negative', async () => {
    const tx = {
      inventorySession: {
        findFirst: vi.fn(async () =>
          sessionRow({ items: [countedItem('2')] }),
        ),
      },
      stockBalance: {
        updateMany: vi.fn(async () => ({ count: 0 })),
        findUnique: vi.fn(async () => ({
          quantity: new Prisma.Decimal('2'),
        })),
        upsert: vi.fn(),
      },
      organization: {
        findUnique: vi.fn(async () => ({ allowNegativeStock: false })),
      },
    };
    const { repository } = createRepository(tx);
    await expect(
      repository.approveCount({
        organizationId: ORGANIZATION_ID,
        sessionId: SESSION_ID,
        approvedByMemberId: 'member-id',
      }),
    ).rejects.toMatchObject({
      code: 'COUNTING_NEGATIVE_STOCK',
      details: {
        productId: PRODUCT_ID,
        warehouseId: WAREHOUSE_ID,
        requested: '-3',
        available: '2',
      },
    });
  });

  it('allows negative count adjustments when the organization permits it', async () => {
    const fullSession = sessionRow({
      status: 'COMPLETED',
      items: [countedItem('2')],
    });
    const tx = {
      inventorySession: {
        findFirst: vi
          .fn()
          .mockResolvedValueOnce(sessionRow({ items: [countedItem('2')] })),
        updateMany: vi.fn(async () => ({ count: 1 })),
        findUnique: vi.fn(async () => fullSession),
      },
      stockBalance: {
        updateMany: vi.fn(async () => ({ count: 0 })),
        findUnique: vi.fn(async () => ({
          quantity: new Prisma.Decimal('2'),
        })),
        upsert: vi.fn(async () => ({
          quantity: new Prisma.Decimal('-1'),
        })),
      },
      organization: {
        findUnique: vi.fn(async () => ({ allowNegativeStock: true })),
      },
      stockMovement: {
        create: vi.fn(async () => ({ id: 'movement-id' })),
      },
    };
    const { repository } = createRepository(tx);

    const result = await repository.approveCount({
      organizationId: ORGANIZATION_ID,
      sessionId: SESSION_ID,
      approvedByMemberId: 'member-id',
    });

    expect(result.status).toBe('COMPLETED');
    expect(tx.stockBalance.upsert).toHaveBeenCalledWith(
      expect.objectContaining({
        create: expect.objectContaining({
          quantity: new Prisma.Decimal('-3'),
        }),
        update: {
          quantity: { increment: new Prisma.Decimal('-3') },
          version: { increment: 1 },
        },
      }),
    );
  });

  it('reports missing sessions and state conflicts when cancelling', async () => {
    const tx = {};
    const { repository, prisma } = createRepository(tx);
    prisma.inventorySession.updateMany.mockResolvedValue({ count: 0 });
    prisma.inventorySession.findFirst.mockResolvedValue(null);

    await expect(
      repository.cancelCount({
        organizationId: ORGANIZATION_ID,
        sessionId: SESSION_ID,
        cancelledByMemberId: 'member-id',
      }),
    ).rejects.toMatchObject({
      code: 'COUNTING_INVENTORY_SESSION_NOT_FOUND',
    });

    prisma.inventorySession.findFirst.mockResolvedValue({
      status: 'COMPLETED',
    });
    await expect(
      repository.cancelCount({
        organizationId: ORGANIZATION_ID,
        sessionId: SESSION_ID,
        cancelledByMemberId: 'member-id',
      }),
    ).rejects.toMatchObject({
      code: 'COUNTING_SESSION_STATE_CONFLICT',
      details: { action: 'cancel', status: 'COMPLETED' },
    });
  });
});
