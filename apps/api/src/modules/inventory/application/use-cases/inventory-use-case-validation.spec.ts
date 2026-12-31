import { describe, expect, it, vi } from 'vitest';
import { RecordStockReceiptUseCase } from './record-stock-receipt.use-case.js';
import { RecordStockIssueUseCase } from './record-stock-issue.use-case.js';
import { TransferStockUseCase } from './transfer-stock.use-case.js';
import { AdjustStockUseCase } from './adjust-stock.use-case.js';
import { ReverseStockMovementUseCase } from './reverse-stock-movement.use-case.js';
import { ViewMovementHistoryUseCase } from './view-movement-history.use-case.js';
import { ExportMovementHistoryUseCase } from './export-movement-history.use-case.js';
import type {
  InventoryMovementRecord,
  InventoryRepositoryPort,
  PostInventoryMovementInput,
} from '@inventory/domain/ports/inventory.repository.port.js';
import type { InventoryAuthorizer } from '@inventory/application/services/inventory-authorizer.js';

const context = { organizationId: 'organization-id', memberId: 'member-id' };
const authorizer = {
  requirePermission: vi.fn(async () => undefined),
} as unknown as InventoryAuthorizer;

function createUseCases() {
  const repository = {
    postMovement: vi.fn(
      async (_input: PostInventoryMovementInput): Promise<InventoryMovementRecord> => {
        throw new Error('should not be called');
      },
    ),
    findMovementById: vi.fn(
      async (): Promise<InventoryMovementRecord | null> => null,
    ),
    listMovementHistory: vi.fn(async () => ({
      items: [],
      total: 0,
      page: 1,
      limit: 1000,
    })),
  } satisfies Pick<
    InventoryRepositoryPort,
    'postMovement' | 'findMovementById' | 'listMovementHistory'
  >;
  return {
    repository,
    receipt: new RecordStockReceiptUseCase(repository, authorizer),
    issue: new RecordStockIssueUseCase(repository, authorizer),
    transfer: new TransferStockUseCase(repository, authorizer),
    adjust: new AdjustStockUseCase(repository, authorizer),
    reverse: new ReverseStockMovementUseCase(repository, authorizer),
    history: new ViewMovementHistoryUseCase(repository, authorizer),
    exportHistory: new ExportMovementHistoryUseCase(repository, authorizer),
  };
}

describe('inventory use case validation', () => {
  it('validates receipt quantities, idempotency keys, and dates', async () => {
    const { receipt } = createUseCases();
    const base = {
      productId: 'product-id',
      warehouseId: 'warehouse-id',
      quantity: 1,
      idempotencyKey: 'key-1',
    };

    await expect(
      receipt.execute(context, { ...base, quantity: 0 }),
    ).rejects.toMatchObject({
      code: 'INVENTORY_QUANTITY_NOT_POSITIVE',
      details: { field: 'quantity', quantity: 0 },
    });
    await expect(
      receipt.execute(context, { ...base, quantity: 1.2345 }),
    ).rejects.toMatchObject({
      code: 'INVENTORY_QUANTITY_INVALID',
      details: { field: 'quantity', scale: 3 },
    });
    await expect(
      receipt.execute(context, { ...base, idempotencyKey: '   ' }),
    ).rejects.toMatchObject({
      code: 'INVENTORY_IDEMPOTENCY_KEY_REQUIRED',
    });
    await expect(
      receipt.execute(context, { ...base, occurredAt: new Date('invalid') }),
    ).rejects.toMatchObject({
      code: 'INVENTORY_INVALID_DATE',
      details: { field: 'occurredAt' },
    });
  });

  it('validates issue quantities, idempotency keys, and dates', async () => {
    const { issue } = createUseCases();
    const base = {
      productId: 'product-id',
      warehouseId: 'warehouse-id',
      quantity: 1,
      idempotencyKey: 'key-1',
    };

    await expect(
      issue.execute(context, { ...base, quantity: -1 }),
    ).rejects.toMatchObject({
      code: 'INVENTORY_QUANTITY_NOT_POSITIVE',
    });
    await expect(
      issue.execute(context, { ...base, quantity: 1.2345 }),
    ).rejects.toMatchObject({
      code: 'INVENTORY_QUANTITY_INVALID',
    });
    await expect(
      issue.execute(context, { ...base, idempotencyKey: '' }),
    ).rejects.toMatchObject({
      code: 'INVENTORY_IDEMPOTENCY_KEY_REQUIRED',
    });
    await expect(
      issue.execute(context, { ...base, occurredAt: new Date('invalid') }),
    ).rejects.toMatchObject({
      code: 'INVENTORY_INVALID_DATE',
    });
  });

  it('validates transfers including same-warehouse conflicts', async () => {
    const { transfer } = createUseCases();
    const base = {
      productId: 'product-id',
      sourceWarehouseId: 'warehouse-a',
      destinationWarehouseId: 'warehouse-b',
      quantity: 1,
      idempotencyKey: 'key-1',
    };

    await expect(
      transfer.execute(context, {
        ...base,
        destinationWarehouseId: 'warehouse-a',
      }),
    ).rejects.toMatchObject({
      code: 'INVENTORY_TRANSFER_SAME_WAREHOUSE',
      details: { warehouseId: 'warehouse-a' },
    });
    await expect(
      transfer.execute(context, { ...base, quantity: 0 }),
    ).rejects.toMatchObject({
      code: 'INVENTORY_QUANTITY_NOT_POSITIVE',
    });
    await expect(
      transfer.execute(context, { ...base, quantity: 1.2345 }),
    ).rejects.toMatchObject({
      code: 'INVENTORY_QUANTITY_INVALID',
    });
    await expect(
      transfer.execute(context, { ...base, idempotencyKey: ' ' }),
    ).rejects.toMatchObject({
      code: 'INVENTORY_IDEMPOTENCY_KEY_REQUIRED',
    });
    await expect(
      transfer.execute(context, { ...base, occurredAt: new Date('invalid') }),
    ).rejects.toMatchObject({
      code: 'INVENTORY_INVALID_DATE',
    });
  });

  it('validates adjustments for finite non-zero scaled quantities', async () => {
    const { adjust } = createUseCases();
    const base = {
      productId: 'product-id',
      warehouseId: 'warehouse-id',
      quantity: 1,
      reasonCode: 'DAMAGED' as const,
      idempotencyKey: 'key-1',
    };

    await expect(
      adjust.execute(context, { ...base, quantity: Number.NaN }),
    ).rejects.toMatchObject({
      code: 'INVENTORY_QUANTITY_INVALID',
      details: { field: 'quantity' },
    });
    await expect(
      adjust.execute(context, { ...base, quantity: 0 }),
    ).rejects.toMatchObject({
      code: 'INVENTORY_QUANTITY_ZERO',
    });
    await expect(
      adjust.execute(context, { ...base, quantity: 1.2345 }),
    ).rejects.toMatchObject({
      code: 'INVENTORY_QUANTITY_INVALID',
    });
    await expect(
      adjust.execute(context, { ...base, idempotencyKey: ' ' }),
    ).rejects.toMatchObject({
      code: 'INVENTORY_IDEMPOTENCY_KEY_REQUIRED',
    });
    await expect(
      adjust.execute(context, { ...base, occurredAt: new Date('invalid') }),
    ).rejects.toMatchObject({
      code: 'INVENTORY_INVALID_DATE',
      details: { field: 'occurredAt' },
    });
  });

  it('validates reversal inputs and movement states', async () => {
    const { reverse, repository } = createUseCases();
    const base = {
      movementId: 'movement-id',
      idempotencyKey: 'reversal-1',
      reason: 'Incorrect receipt',
    };

    await expect(
      reverse.execute(context, { ...base, idempotencyKey: ' ' }),
    ).rejects.toMatchObject({ code: 'INVENTORY_IDEMPOTENCY_KEY_REQUIRED' });
    await expect(
      reverse.execute(context, { ...base, reason: ' ' }),
    ).rejects.toMatchObject({
      code: 'INVENTORY_REVERSAL_REASON_REQUIRED',
    });
    await expect(reverse.execute(context, base)).rejects.toMatchObject({
      code: 'INVENTORY_MOVEMENT_NOT_FOUND',
      details: { movementId: 'movement-id' },
    });

    repository.findMovementById.mockResolvedValue({
      id: 'movement-id',
      organizationId: 'organization-id',
      createdByMemberId: 'member-id',
      inventorySessionId: null,
      reversalOfId: 'original-id',
      reversedById: null,
      type: 'RECEIPT',
      reasonCode: null,
      reversalReason: null,
      reference: null,
      notes: null,
      idempotencyKey: 'key-1',
      occurredAt: new Date(),
      createdAt: new Date(),
      entries: [],
    });
    await expect(reverse.execute(context, base)).rejects.toMatchObject({
      code: 'INVENTORY_REVERSAL_NOT_ALLOWED',
      details: { movementId: 'movement-id', reason: 'reversal_movement' },
    });

    repository.findMovementById.mockResolvedValue({
      id: 'movement-id',
      organizationId: 'organization-id',
      createdByMemberId: 'member-id',
      inventorySessionId: null,
      reversalOfId: null,
      reversedById: 'reversal-id',
      type: 'RECEIPT',
      reasonCode: null,
      reversalReason: null,
      reference: null,
      notes: null,
      idempotencyKey: 'key-1',
      occurredAt: new Date(),
      createdAt: new Date(),
      entries: [],
    });
    await expect(reverse.execute(context, base)).rejects.toMatchObject({
      code: 'INVENTORY_REVERSAL_NOT_ALLOWED',
      details: { movementId: 'movement-id', reason: 'already_reversed' },
    });
  });

  it('preserves decimal precision when reversing movements', async () => {
    const { reverse, repository } = createUseCases();
    repository.findMovementById.mockResolvedValue({
      id: 'movement-id',
      organizationId: 'organization-id',
      createdByMemberId: 'member-id',
      inventorySessionId: null,
      reversalOfId: null,
      reversedById: null,
      type: 'RECEIPT',
      reasonCode: null,
      reversalReason: null,
      reference: null,
      notes: null,
      idempotencyKey: 'key-1',
      occurredAt: new Date(),
      createdAt: new Date(),
      entries: [
        {
          id: 'entry-id',
          organizationId: 'organization-id',
          movementId: 'movement-id',
          productId: 'product-id',
          warehouseId: 'warehouse-id',
          delta: '0.100',
          balanceAfter: '0.100',
          createdAt: new Date(),
        },
      ],
    });
    repository.postMovement.mockResolvedValue({} as never);

    await reverse.execute(context, {
      movementId: 'movement-id',
      idempotencyKey: 'reversal-1',
      reason: 'Incorrect receipt',
    });

    expect(repository.postMovement).toHaveBeenCalledWith(
      expect.objectContaining({
        entries: [
          {
            productId: 'product-id',
            warehouseId: 'warehouse-id',
            delta: '-0.100',
          },
        ],
      }),
    );
  });

  it('validates date filters for movement history and exports', async () => {
    const { history, exportHistory } = createUseCases();
    const from = new Date('2026-02-01T00:00:00.000Z');
    const to = new Date('2026-01-01T00:00:00.000Z');

    await expect(
      history.execute(context, {
        from: new Date('invalid'),
        page: 1,
        limit: 20,
      }),
    ).rejects.toMatchObject({
      code: 'INVENTORY_INVALID_DATE',
      details: { field: 'from' },
    });
    await expect(
      history.execute(context, {
        to: new Date('invalid'),
        page: 1,
        limit: 20,
      }),
    ).rejects.toMatchObject({
      code: 'INVENTORY_INVALID_DATE',
      details: { field: 'to' },
    });
    await expect(
      history.execute(context, { from, to, page: 1, limit: 20 }),
    ).rejects.toMatchObject({
      code: 'INVENTORY_INVALID_DATE_RANGE',
      details: {
        from: from.toISOString(),
        to: to.toISOString(),
      },
    });
    await expect(
      exportHistory.execute(context, { from, to }),
    ).rejects.toMatchObject({
      code: 'INVENTORY_INVALID_DATE_RANGE',
    });
  });
});
