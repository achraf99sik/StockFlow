import { describe, expect, it } from 'vitest';
import {
  OfflineStockMovementFormSchema,
  buildLocalSyncOperation,
  buildOfflineMovementPayload,
  countLocalOperationsByStatus,
  describeOfflineMovementPayload,
  describeSyncChange,
  isFailedOperation,
  isPushableOperation,
  toSyncOperationRequest,
  type LocalSyncOperation,
} from './sync.forms.js';

const organizationId = '0190f1b2-0000-7000-8000-000000000001';
const deviceId = '0190f1b2-0000-7000-8000-000000000002';
const operationId = '0190f1b2-0000-7000-8000-000000000003';
const productId = '0190f1b2-0000-7000-8000-000000000020';
const warehouseId = '0190f1b2-0000-7000-8000-000000000030';
const sourceWarehouseId = '0190f1b2-0000-7000-8000-000000000031';

const product = {
  id: productId,
  categoryId: null,
  sku: 'SKU-001',
  name: 'Widget',
  description: null,
  unit: 'PIECE' as const,
  reorderLevel: null,
  unitCost: null,
  isActive: true,
  version: 0,
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
  deletedAt: null,
  barcodes: [],
};

const warehouse = {
  id: warehouseId,
  code: 'MAIN',
  name: 'Main Warehouse',
  description: null,
  isActive: true,
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
  deletedAt: null,
};

const sourceWarehouse = {
  ...warehouse,
  id: sourceWarehouseId,
  code: 'SOURCE',
  name: 'Source Warehouse',
};

function baseFormValues() {
  return {
    type: 'RECEIPT',
    productId,
    warehouseId,
    sourceWarehouseId: '',
    destinationWarehouseId: '',
    quantity: '5',
    reasonCode: 'CORRECTION',
    reference: 'REF-1',
    notes: 'Offline capture',
    occurredAt: '',
  };
}

function buildOperation(
  overrides: Partial<LocalSyncOperation> = {},
): LocalSyncOperation {
  return {
    operationId,
    organizationId,
    deviceId,
    operationType: 'CREATE',
    entityType: 'STOCK_MOVEMENT',
    entityId: null,
    payload: {
      type: 'RECEIPT',
      productId,
      warehouseId,
      quantity: 5,
      idempotencyKey: operationId,
    },
    baseVersion: null,
    clientCreatedAt: '2026-02-01T09:00:00.000Z',
    status: 'PENDING',
    attempts: 0,
    nextRetryAt: null,
    createdAt: '2026-02-01T09:00:00.000Z',
    updatedAt: '2026-02-01T09:00:00.000Z',
    processedAt: null,
    errorMessage: null,
    serverOperationId: null,
    serverEntityId: null,
    ...overrides,
  };
}

describe('offline synchronization forms', () => {
  it('validates movement type specific fields', () => {
    const transfer = OfflineStockMovementFormSchema.safeParse({
      ...baseFormValues(),
      type: 'TRANSFER',
      warehouseId: '',
      sourceWarehouseId,
      destinationWarehouseId: sourceWarehouseId,
    });
    expect(transfer.success).toBe(false);

    const adjustment = OfflineStockMovementFormSchema.safeParse({
      ...baseFormValues(),
      type: 'ADJUSTMENT',
      quantity: '0',
    });
    expect(adjustment.success).toBe(false);

    const valid = OfflineStockMovementFormSchema.safeParse({
      ...baseFormValues(),
      type: 'ADJUSTMENT',
      quantity: '-2.5',
      reasonCode: 'DAMAGED',
    });
    expect(valid.success).toBe(true);
  });

  it('builds backend stock movement payloads with operation idempotency keys', () => {
    const values = OfflineStockMovementFormSchema.parse({
      ...baseFormValues(),
      type: 'TRANSFER',
      warehouseId: '',
      sourceWarehouseId,
      destinationWarehouseId: warehouseId,
      occurredAt: '2026-02-01T09:30',
    });

    expect(buildOfflineMovementPayload(operationId, values)).toEqual({
      type: 'TRANSFER',
      productId,
      sourceWarehouseId,
      destinationWarehouseId: warehouseId,
      quantity: 5,
      idempotencyKey: operationId,
      reference: 'REF-1',
      notes: 'Offline capture',
      occurredAt: new Date('2026-02-01T09:30').toISOString(),
    });

    const adjustmentPayload = buildOfflineMovementPayload(operationId, {
      ...values,
      type: 'ADJUSTMENT',
      warehouseId,
      quantity: '-2',
      reasonCode: 'DAMAGED',
    });
    expect(adjustmentPayload).toMatchObject({
      type: 'ADJUSTMENT',
      warehouseId,
      quantity: -2,
      reasonCode: 'DAMAGED',
      idempotencyKey: operationId,
    });
  });

  it('builds local queue operations and converts them to sync requests', () => {
    const values = OfflineStockMovementFormSchema.parse(baseFormValues());
    const operation = buildLocalSyncOperation({
      operationId,
      organizationId,
      deviceId,
      values,
      createdAt: '2026-02-01T09:00:00.000Z',
    });

    expect(operation).toMatchObject({
      operationId,
      organizationId,
      deviceId,
      operationType: 'CREATE',
      entityType: 'STOCK_MOVEMENT',
      status: 'PENDING',
      attempts: 0,
    });
    expect(toSyncOperationRequest(operation)).toEqual({
      operationId,
      operationType: 'CREATE',
      entityType: 'STOCK_MOVEMENT',
      payload: operation.payload,
      clientCreatedAt: '2026-02-01T09:00:00.000Z',
    });
  });

  it('classifies queue operations and summarizes local statuses', () => {
    const operations = [
      buildOperation(),
      buildOperation({ operationId: 'op-2', status: 'RETRY' }),
      buildOperation({ operationId: 'op-3', status: 'CONFLICT' }),
      buildOperation({ operationId: 'op-4', status: 'REJECTED' }),
      buildOperation({ operationId: 'op-5', status: 'ACCEPTED' }),
    ];

    expect(operations.map(isPushableOperation)).toEqual([
      true,
      true,
      false,
      false,
      false,
    ]);
    expect(operations.map(isFailedOperation)).toEqual([
      false,
      false,
      false,
      true,
      false,
    ]);
    expect(countLocalOperationsByStatus(operations)).toEqual({
      PENDING: 1,
      PROCESSING: 0,
      ACCEPTED: 1,
      REJECTED: 1,
      CONFLICT: 1,
      RETRY: 1,
      FAILED: 0,
    });
  });

  it('describes movement payloads using cached reference data', () => {
    const productsById = new Map([[productId, product]]);
    const warehousesById = new Map([
      [warehouseId, warehouse],
      [sourceWarehouseId, sourceWarehouse],
    ]);

    expect(
      describeOfflineMovementPayload(
        {
          type: 'TRANSFER',
          productId,
          sourceWarehouseId,
          destinationWarehouseId: warehouseId,
          quantity: 2,
        },
        productsById,
        warehousesById,
      ),
    ).toBe(
      'Transfer · Widget (SKU-001) · 2 Piece · Source Warehouse (SOURCE) → Main Warehouse (MAIN)',
    );

    expect(
      describeOfflineMovementPayload(
        {
          type: 'ADJUSTMENT',
          productId,
          warehouseId,
          quantity: -1,
          reasonCode: 'DAMAGED',
        },
        productsById,
        warehousesById,
      ),
    ).toBe(
      'Adjustment · Widget (SKU-001) · -1 Piece · Main Warehouse (MAIN) · Damaged',
    );
  });

  it('summarizes pulled stock movement changes', () => {
    expect(
      describeSyncChange({
        id: operationId,
        sequence: '4',
        entityType: 'STOCK_MOVEMENT',
        entityId: productId,
        changeType: 'UPSERT',
        payload: { type: 'RECEIPT', entries: [{}, {}] },
        createdAt: '2026-02-01T09:00:00.000Z',
      }),
    ).toBe('Receipt movement (2 entries)');
  });
});
