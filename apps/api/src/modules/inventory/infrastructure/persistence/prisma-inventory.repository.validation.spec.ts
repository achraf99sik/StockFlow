import { describe, expect, it, vi } from 'vitest';
import { Prisma } from '@prisma/types/client.js';
import { PrismaInventoryRepository } from './prisma-inventory.repository.js';
import type { PostInventoryMovementInput } from '@inventory/domain/ports/inventory.repository.port.js';
import {
  InventoryEntryValidationError,
  InventoryIdempotencyConflictError,
  InventoryIdempotencyKeyRequiredError,
  InventoryInsufficientStockError,
  InventoryProductNotFoundError,
  InventoryReversalNotAllowedError,
  InventoryWarehouseNotFoundError,
} from '@inventory/domain/errors/inventory-domain.errors.js';

const PRODUCT_ID = '123e4567-e89b-42d3-a456-426614174001';
const WAREHOUSE_ID = '123e4567-e89b-42d3-a456-426614174002';

function movementInput(
  overrides: Partial<PostInventoryMovementInput> = {},
): PostInventoryMovementInput {
  return {
    organizationId: 'organization-id',
    createdByMemberId: 'member-id',
    type: 'ISSUE',
    idempotencyKey: 'key-1',
    entries: [
      {
        productId: PRODUCT_ID,
        warehouseId: WAREHOUSE_ID,
        delta: '-5',
      },
    ],
    ...overrides,
  };
}

function movementRow(
  overrides: {
    delta?: string;
    reversedBy?: { id: string } | null;
    reversalOfId?: string | null;
  } = {},
) {
  return {
    id: 'movement-id',
    organizationId: 'organization-id',
    createdByMemberId: 'member-id',
    inventorySessionId: null,
    reversalOfId: overrides.reversalOfId ?? null,
    reversedBy: overrides.reversedBy ?? null,
    type: 'ISSUE',
    reasonCode: null,
    reversalReason: null,
    reference: null,
    notes: null,
    idempotencyKey: 'key-1',
    occurredAt: new Date('2026-01-01T00:00:00.000Z'),
    createdAt: new Date('2026-01-01T00:00:00.000Z'),
    entries: [
      {
        id: 'entry-id',
        organizationId: 'organization-id',
        movementId: 'movement-id',
        productId: PRODUCT_ID,
        warehouseId: WAREHOUSE_ID,
        delta: new Prisma.Decimal(overrides.delta ?? '-5'),
        balanceAfter: new Prisma.Decimal('0'),
        createdAt: new Date('2026-01-01T00:00:00.000Z'),
      },
    ],
  };
}

function createRepository(tx: unknown, prismaOverrides: Record<string, unknown> = {}) {
  const prisma = {
    $transaction: vi.fn(async (callback: (client: unknown) => unknown) =>
      callback(tx),
    ),
    stockMovement: {
      findUnique: vi.fn(async () => null),
    },
    ...prismaOverrides,
  };
  return {
    repository: new PrismaInventoryRepository(prisma as never),
    prisma,
  };
}

function createMovementTx(overrides: Record<string, unknown> = {}) {
  return {
    stockMovement: {
      findUnique: vi.fn(async () => null),
      create: vi.fn(async ({ data }: { data: Record<string, unknown> }) => ({
        ...movementRow({ delta: '-5' }),
        ...data,
        reversedBy: null,
        entries: (data.entries as { create: Array<Record<string, unknown>> })
          .create,
      })),
    },
    product: { findFirst: vi.fn(async () => ({ id: PRODUCT_ID })) },
    warehouse: { findFirst: vi.fn(async () => ({ id: WAREHOUSE_ID })) },
    stockBalance: {
      updateMany: vi.fn(async () => ({ count: 0 })),
      findUnique: vi.fn(async () => ({
        quantity: new Prisma.Decimal('2'),
      })),
      upsert: vi.fn(async () => ({
        quantity: new Prisma.Decimal('-3'),
      })),
    },
    organization: {
      findUnique: vi.fn(async () => ({ allowNegativeStock: false })),
    },
    ...overrides,
  };
}

describe('PrismaInventoryRepository validation', () => {
  it('requires at least one ledger entry', async () => {
    const { repository } = createRepository({});
    await expect(
      repository.postMovement(movementInput({ entries: [] })),
    ).rejects.toMatchObject({
      code: 'INVENTORY_ENTRIES_REQUIRED',
    });
  });

  it.each([
    ['not-a-number', 'INVENTORY_INVALID_DELTA'],
    ['1.2345', 'INVENTORY_INVALID_DELTA'],
    ['0', 'INVENTORY_INVALID_DELTA'],
  ])('rejects invalid delta %s', async (delta, code) => {
    const { repository } = createRepository({});
    await expect(
      repository.postMovement(
        movementInput({
          entries: [
            { productId: PRODUCT_ID, warehouseId: WAREHOUSE_ID, delta },
          ],
        }),
      ),
    ).rejects.toMatchObject({
      code,
      details: { productId: PRODUCT_ID, warehouseId: WAREHOUSE_ID },
    });
  });

  it('rejects duplicate product and warehouse entries', async () => {
    const { repository } = createRepository({});
    await expect(
      repository.postMovement(
        movementInput({
          entries: [
            { productId: PRODUCT_ID, warehouseId: WAREHOUSE_ID, delta: '-1' },
            { productId: PRODUCT_ID, warehouseId: WAREHOUSE_ID, delta: '-2' },
          ],
        }),
      ),
    ).rejects.toMatchObject({
      code: 'INVENTORY_DUPLICATE_ENTRY',
      details: { productId: PRODUCT_ID, warehouseId: WAREHOUSE_ID },
    });
  });

  it('requires an idempotency key', async () => {
    const { repository } = createRepository({});
    await expect(
      repository.postMovement(movementInput({ idempotencyKey: '   ' })),
    ).rejects.toBeInstanceOf(InventoryIdempotencyKeyRequiredError);
  });

  it('returns an existing movement with the same idempotency payload', async () => {
    const tx = createMovementTx({
      stockMovement: {
        findUnique: vi.fn(async () => movementRow()),
        create: vi.fn(),
      },
    });
    const { repository } = createRepository(tx);
    const result = await repository.postMovement(movementInput());
    expect(result.id).toBe('movement-id');
    expect(tx.stockMovement.create).not.toHaveBeenCalled();
  });

  it('rejects an idempotency key reused with a different payload', async () => {
    const tx = createMovementTx({
      stockMovement: {
        findUnique: vi.fn(async () => movementRow({ delta: '-9' })),
        create: vi.fn(),
      },
    });
    const { repository } = createRepository(tx);
    await expect(repository.postMovement(movementInput())).rejects.toMatchObject({
      code: 'INVENTORY_IDEMPOTENCY_CONFLICT',
      details: { idempotencyKey: 'key-1' },
    });
    await expect(repository.postMovement(movementInput())).rejects.toBeInstanceOf(
      InventoryIdempotencyConflictError,
    );
  });

  it('reports a missing active product with its identifier', async () => {
    const tx = createMovementTx({
      product: { findFirst: vi.fn(async () => null) },
    });
    const { repository } = createRepository(tx);
    await expect(repository.postMovement(movementInput())).rejects.toMatchObject({
      code: 'INVENTORY_PRODUCT_NOT_FOUND',
      details: { productId: PRODUCT_ID },
    });
    await expect(repository.postMovement(movementInput())).rejects.toBeInstanceOf(
      InventoryProductNotFoundError,
    );
  });

  it('reports a missing active warehouse with its identifier', async () => {
    const tx = createMovementTx({
      warehouse: {
        findFirst: vi.fn(async ({ where }: { where: { id: string } }) =>
          where.id === PRODUCT_ID ? { id: PRODUCT_ID } : null,
        ),
      },
    });
    const { repository } = createRepository(tx);
    await expect(
      repository.postMovement(
        movementInput({
          entries: [
            { productId: PRODUCT_ID, warehouseId: WAREHOUSE_ID, delta: '-5' },
          ],
        }),
      ),
    ).rejects.toMatchObject({
      code: 'INVENTORY_WAREHOUSE_NOT_FOUND',
      details: { warehouseId: WAREHOUSE_ID },
    });
    await expect(
      repository.postMovement(
        movementInput({
          entries: [
            { productId: PRODUCT_ID, warehouseId: WAREHOUSE_ID, delta: '-5' },
          ],
        }),
      ),
    ).rejects.toBeInstanceOf(InventoryWarehouseNotFoundError);
  });

  it('reports insufficient stock with requested and available quantities', async () => {
    const tx = createMovementTx();
    const { repository } = createRepository(tx);
    await expect(repository.postMovement(movementInput())).rejects.toMatchObject({
      code: 'INVENTORY_INSUFFICIENT_STOCK',
      details: {
        productId: PRODUCT_ID,
        warehouseId: WAREHOUSE_ID,
        requested: '-5',
        available: '2',
      },
    });
    await expect(repository.postMovement(movementInput())).rejects.toBeInstanceOf(
      InventoryInsufficientStockError,
    );
  });

  it('allows negative stock when the organization permits it', async () => {
    const tx = createMovementTx({
      organization: {
        findUnique: vi.fn(async () => ({ allowNegativeStock: true })),
      },
    });
    const { repository } = createRepository(tx);
    const result = await repository.postMovement(movementInput());

    expect(result.entries[0]?.delta).toBe('-5');
    expect(tx.stockBalance.upsert).toHaveBeenCalledWith(
      expect.objectContaining({
        update: {
          quantity: { increment: new Prisma.Decimal('-5') },
          version: { increment: 1 },
        },
      }),
    );
  });

  it('maps a unique reversal conflict to a specific reversal error', async () => {
    const prisma = {
      $transaction: vi.fn(async () => {
        throw { code: 'P2002', meta: { target: ['organizationId', 'reversalOfId'] } };
      }),
      stockMovement: { findUnique: vi.fn() },
    };
    const repository = new PrismaInventoryRepository(prisma as never);
    await expect(
      repository.postMovement(
        movementInput({
          reversalOfId: 'original-movement-id',
          entries: [
            { productId: PRODUCT_ID, warehouseId: WAREHOUSE_ID, delta: '-5' },
          ],
        }),
      ),
    ).rejects.toMatchObject({
      code: 'INVENTORY_REVERSAL_NOT_ALLOWED',
      details: {
        movementId: 'original-movement-id',
        reason: 'already_reversed',
      },
    });
    await expect(
      repository.postMovement(
        movementInput({
          reversalOfId: 'original-movement-id',
          entries: [
            { productId: PRODUCT_ID, warehouseId: WAREHOUSE_ID, delta: '-5' },
          ],
        }),
      ),
    ).rejects.toBeInstanceOf(InventoryReversalNotAllowedError);
  });

  it('exports validation error types for entry failures', () => {
    const error = new InventoryEntryValidationError(
      'INVENTORY_ENTRIES_REQUIRED',
      'Entries required.',
    );
    expect(error.code).toBe('INVENTORY_ENTRIES_REQUIRED');
  });
});
