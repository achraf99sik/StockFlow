import { describe, expect, it, vi } from 'vitest';
import { RecordOfflineOperationsUseCase } from './record-offline-operations.use-case.js';
import { PullChangesUseCase } from './pull-changes.use-case.js';
import { SynchronizePendingOperationsUseCase } from './synchronize-pending-operations.use-case.js';
import type {
  SyncOperationRecord,
  SyncRepositoryPort,
} from '@sync/domain/ports/sync.repository.port.js';
import type { SyncAuthorizer } from '@sync/application/services/sync-authorizer.js';
import type { InventoryRepositoryPort } from '@inventory/domain/ports/inventory.repository.port.js';
import type { InventoryMovementRecord } from '@inventory/domain/ports/inventory.repository.port.js';

const context = { organizationId: 'organization-id', memberId: 'member-id' };
const authorizer = {
  requirePermission: vi.fn(async () => undefined),
} as unknown as SyncAuthorizer;
const PRODUCT_ID = '123e4567-e89b-42d3-a456-426614174001';
const WAREHOUSE_ID = '123e4567-e89b-42d3-a456-426614174002';
const OTHER_WAREHOUSE_ID = '123e4567-e89b-42d3-a456-426614174003';

function deviceOperation() {
  return {
    operationId: 'operation-id',
    operationType: 'CREATE' as const,
    entityType: 'STOCK_MOVEMENT' as const,
    payload: {},
  };
}

function createOfflineUseCase() {
  const repository = {
    ensureDevice: vi.fn(async () => ({}) as never),
    recordOperations: vi.fn(async () => []),
  } satisfies Pick<SyncRepositoryPort, 'ensureDevice' | 'recordOperations'>;
  return {
    repository,
    useCase: new RecordOfflineOperationsUseCase(repository, authorizer),
  };
}

describe('RecordOfflineOperationsUseCase validation', () => {
  it('validates device fields and operation list', async () => {
    const { useCase, repository } = createOfflineUseCase();
    const base = {
      deviceId: 'device-id',
      deviceName: 'Scanner',
      operations: [deviceOperation()],
    };

    await expect(
      useCase.execute(context, { ...base, deviceId: '  ' }),
    ).rejects.toMatchObject({
      code: 'SYNC_DEVICE_ID_REQUIRED',
      details: { field: 'deviceId' },
    });
    await expect(
      useCase.execute(context, { ...base, deviceName: '  ' }),
    ).rejects.toMatchObject({
      code: 'SYNC_DEVICE_NAME_REQUIRED',
      details: { field: 'deviceName' },
    });
    await expect(
      useCase.execute(context, { ...base, operations: [] }),
    ).rejects.toMatchObject({
      code: 'SYNC_OPERATIONS_REQUIRED',
      details: { field: 'operations' },
    });
    expect(repository.ensureDevice).not.toHaveBeenCalled();
  });

  it('validates each offline operation', async () => {
    const { useCase } = createOfflineUseCase();
    const base = {
      deviceId: 'device-id',
      deviceName: 'Scanner',
      operations: [deviceOperation()],
    };

    await expect(
      useCase.execute(context, {
        ...base,
        operations: [{ ...deviceOperation(), operationId: ' ' }],
      }),
    ).rejects.toMatchObject({
      code: 'SYNC_OPERATION_ID_REQUIRED',
      details: { index: 0, field: 'operationId' },
    });
    await expect(
      useCase.execute(context, {
        ...base,
        operations: [deviceOperation(), deviceOperation()],
      }),
    ).rejects.toMatchObject({
      code: 'SYNC_DUPLICATE_OPERATION',
      details: { operationId: 'operation-id' },
    });
    await expect(
      useCase.execute(context, {
        ...base,
        operations: [{ ...deviceOperation(), entityType: 'PRODUCT' }],
      }),
    ).rejects.toMatchObject({
      code: 'SYNC_OPERATION_ENTITY_UNSUPPORTED',
      details: { index: 0, field: 'entityType', value: 'PRODUCT' },
    });
    await expect(
      useCase.execute(context, {
        ...base,
        operations: [
          {
            ...deviceOperation(),
            clientCreatedAt: new Date('invalid'),
          },
        ],
      }),
    ).rejects.toMatchObject({
      code: 'SYNC_CLIENT_DATE_INVALID',
      details: { index: 0, field: 'clientCreatedAt' },
    });
  });

  it('trims device, platform, and operation identifiers', async () => {
    const { useCase, repository } = createOfflineUseCase();
    await useCase.execute(context, {
      deviceId: ' device-id ',
      deviceName: ' Scanner ',
      platform: ' web ',
      operations: [
        { ...deviceOperation(), operationId: ' operation-id ' },
      ],
    });

    expect(repository.ensureDevice).toHaveBeenCalledWith(
      expect.objectContaining({
        deviceId: 'device-id',
        name: 'Scanner',
        platform: 'web',
      }),
    );
    expect(repository.recordOperations).toHaveBeenCalledWith(
      expect.objectContaining({
        deviceId: 'device-id',
        operations: [
          expect.objectContaining({ operationId: 'operation-id' }),
        ],
      }),
    );
  });
});

describe('PullChangesUseCase validation', () => {
  it('validates sequence and limit bounds', async () => {
    const repository = {
      pullChanges: vi.fn(async () => ({ changes: [], nextSequence: 0n })),
    } satisfies Pick<SyncRepositoryPort, 'pullChanges'>;
    const useCase = new PullChangesUseCase(repository, authorizer);

    await expect(
      useCase.execute(context, { afterSequence: -1, limit: 10 }),
    ).rejects.toMatchObject({
      code: 'SYNC_SEQUENCE_INVALID',
      details: { field: 'after', afterSequence: -1 },
    });
    await expect(
      useCase.execute(context, { afterSequence: 1.5, limit: 10 }),
    ).rejects.toMatchObject({ code: 'SYNC_SEQUENCE_INVALID' });
    await expect(
      useCase.execute(context, { afterSequence: 0, limit: 0 }),
    ).rejects.toMatchObject({
      code: 'SYNC_LIMIT_INVALID',
      details: { field: 'limit', limit: 0 },
    });
    await expect(
      useCase.execute(context, { afterSequence: 0, limit: 101 }),
    ).rejects.toMatchObject({ code: 'SYNC_LIMIT_INVALID' });
    await expect(
      useCase.execute(context, { afterSequence: 0, limit: 1.5 }),
    ).rejects.toMatchObject({ code: 'SYNC_LIMIT_INVALID' });
    expect(repository.pullChanges).not.toHaveBeenCalled();
  });
});

function syncOperation(
  overrides: Partial<SyncOperationRecord> = {},
): SyncOperationRecord {
  return {
    id: 'row-id',
    organizationId: 'organization-id',
    deviceId: 'device-id',
    operationId: 'operation-id',
    operationType: 'CREATE',
    entityType: 'STOCK_MOVEMENT',
    entityId: null,
    payload: {
      type: 'RECEIPT',
      productId: PRODUCT_ID,
      warehouseId: WAREHOUSE_ID,
      quantity: 5,
      idempotencyKey: 'receipt-1',
    },
    result: null,
    status: 'PROCESSING',
    baseVersion: null,
    attempts: 1,
    nextRetryAt: new Date(),
    lockedAt: new Date(),
    lockedBy: 'worker-id',
    clientCreatedAt: new Date(),
    createdAt: new Date(),
    processedAt: null,
    errorMessage: null,
    ...overrides,
  };
}

function runSync(operation: SyncOperationRecord) {
  const syncRepository = {
    claimNextOperation: vi
      .fn()
      .mockResolvedValueOnce(operation)
      .mockResolvedValueOnce(null),
    markOperationAccepted: vi.fn(async () => undefined),
    markOperationRejected: vi.fn(async () => undefined),
    markOperationConflict: vi.fn(async () => undefined),
    markOperationRetry: vi.fn(async () => undefined),
    updateDeviceLastSync: vi.fn(async () => undefined),
    appendChange: vi.fn(async () => ({}) as never),
  } satisfies Pick<
    SyncRepositoryPort,
    | 'claimNextOperation'
    | 'markOperationAccepted'
    | 'markOperationRejected'
    | 'markOperationConflict'
    | 'markOperationRetry'
    | 'updateDeviceLastSync'
    | 'appendChange'
  >;
  const inventoryRepository = {
    postMovement: vi.fn(
      async (): Promise<InventoryMovementRecord> => ({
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
        idempotencyKey: 'receipt-1',
        occurredAt: new Date(),
        createdAt: new Date(),
        entries: [],
      }),
    ),
  } satisfies Pick<InventoryRepositoryPort, 'postMovement'>;
  const useCase = new SynchronizePendingOperationsUseCase(
    syncRepository,
    inventoryRepository,
    authorizer,
  );
  return { useCase, syncRepository, inventoryRepository };
}

describe('SynchronizePendingOperationsUseCase payload validation', () => {
  it('rejects payloads with missing, invalid, or out-of-range fields', async () => {
    const cases: Array<{
      payload: Record<string, unknown>;
      message: string;
    }> = [
      {
        payload: { type: 'RECEIPT', idempotencyKey: 'key' },
        message: 'Payload field "productId" is required.',
      },
      {
        payload: {
          type: 'RECEIPT',
          productId: 'not-a-uuid',
          warehouseId: WAREHOUSE_ID,
          quantity: 5,
          idempotencyKey: 'key',
        },
        message: 'Payload field "productId" must be a valid identifier.',
      },
      {
        payload: {
          type: 'RECEIPT',
          productId: PRODUCT_ID,
          warehouseId: WAREHOUSE_ID,
          quantity: 5.1234,
          idempotencyKey: 'key',
        },
        message:
          'Payload field "quantity" must be a number with at most 3 decimal places.',
      },
      {
        payload: {
          type: 'ISSUE',
          productId: PRODUCT_ID,
          warehouseId: WAREHOUSE_ID,
          quantity: 0,
          idempotencyKey: 'key',
        },
        message: 'Receipt and issue quantity must be greater than zero.',
      },
      {
        payload: {
          type: 'RECEIPT',
          productId: PRODUCT_ID,
          warehouseId: WAREHOUSE_ID,
          quantity: 5,
          idempotencyKey: 'key',
          occurredAt: '2026-01-01T10:00:00',
        },
        message: 'Payload occurredAt is invalid.',
      },
      {
        payload: {
          type: 'TRANSFER',
          productId: PRODUCT_ID,
          sourceWarehouseId: WAREHOUSE_ID,
          destinationWarehouseId: WAREHOUSE_ID,
          quantity: 1,
          idempotencyKey: 'key',
        },
        message: 'Source and destination warehouses must be different.',
      },
      {
        payload: {
          type: 'TRANSFER',
          productId: PRODUCT_ID,
          sourceWarehouseId: WAREHOUSE_ID,
          destinationWarehouseId: OTHER_WAREHOUSE_ID,
          quantity: 0,
          idempotencyKey: 'key',
        },
        message: 'Transfer quantity must be greater than zero.',
      },
      {
        payload: {
          type: 'ADJUSTMENT',
          productId: PRODUCT_ID,
          warehouseId: WAREHOUSE_ID,
          quantity: 0,
          reasonCode: 'DAMAGED',
          idempotencyKey: 'key',
        },
        message: 'Adjustment quantity cannot be zero.',
      },
      {
        payload: {
          type: 'ADJUSTMENT',
          productId: PRODUCT_ID,
          warehouseId: WAREHOUSE_ID,
          quantity: 1,
          reasonCode: 'UNKNOWN',
          idempotencyKey: 'key',
        },
        message: 'Payload field "reasonCode" is invalid.',
      },
      {
        payload: {
          type: 'UNKNOWN',
          productId: PRODUCT_ID,
          warehouseId: WAREHOUSE_ID,
          quantity: 1,
          idempotencyKey: 'key',
        },
        message:
          'Only receipt, issue, transfer, and adjustment operations are supported.',
      },
      {
        payload: {
          type: 'RECEIPT',
          productId: PRODUCT_ID,
          warehouseId: WAREHOUSE_ID,
          quantity: 1,
          idempotencyKey: 'key',
          reference: 12,
        },
        message: 'Payload field "reference" must be a string.',
      },
    ];

    for (const testCase of cases) {
      const { useCase, syncRepository, inventoryRepository } = runSync(
        syncOperation({ payload: testCase.payload }),
      );
      const result = await useCase.execute(context, {
        deviceId: 'device-id',
      });
      expect(result.results[0]).toEqual(
        expect.objectContaining({
          operationId: 'operation-id',
          status: 'REJECTED',
          message: testCase.message,
        }),
      );
      expect(syncRepository.markOperationRejected).toHaveBeenCalledWith(
        'organization-id',
        'operation-id',
        testCase.message,
      );
      expect(inventoryRepository.postMovement).not.toHaveBeenCalled();
    }
  });

  it('rejects unsupported operation types and entity types', async () => {
    const { useCase, syncRepository, inventoryRepository } = runSync(
      syncOperation({ operationType: 'UPDATE' }),
    );
    const result = await useCase.execute(context, { deviceId: 'device-id' });
    expect(result.results[0]).toEqual(
      expect.objectContaining({
        status: 'REJECTED',
        message: 'Only create stock movement operations are supported.',
      }),
    );
    expect(syncRepository.markOperationRejected).toHaveBeenCalledOnce();
    expect(inventoryRepository.postMovement).not.toHaveBeenCalled();
  });

  it('builds transfer and adjustment movement inputs with valid payloads', async () => {
    const transfer = runSync(
      syncOperation({
        payload: {
          type: 'TRANSFER',
          productId: PRODUCT_ID,
          sourceWarehouseId: WAREHOUSE_ID,
          destinationWarehouseId: OTHER_WAREHOUSE_ID,
          quantity: 2.5,
          idempotencyKey: 'transfer-1',
          occurredAt: '2026-01-01T10:00:00.000Z',
        },
      }),
    );
    await transfer.useCase.execute(context, { deviceId: 'device-id' });
    expect(transfer.inventoryRepository.postMovement).toHaveBeenCalledWith(
      expect.objectContaining({
        type: 'TRANSFER',
        entries: [
          { productId: PRODUCT_ID, warehouseId: WAREHOUSE_ID, delta: '-2.5' },
          {
            productId: PRODUCT_ID,
            warehouseId: OTHER_WAREHOUSE_ID,
            delta: '2.5',
          },
        ],
        occurredAt: new Date('2026-01-01T10:00:00.000Z'),
      }),
    );

    const adjustment = runSync(
      syncOperation({
        payload: {
          type: 'ADJUSTMENT',
          productId: PRODUCT_ID,
          warehouseId: WAREHOUSE_ID,
          quantity: -1,
          reasonCode: 'DAMAGED',
          idempotencyKey: 'adjustment-1',
        },
      }),
    );
    await adjustment.useCase.execute(context, { deviceId: 'device-id' });
    expect(adjustment.inventoryRepository.postMovement).toHaveBeenCalledWith(
      expect.objectContaining({
        type: 'ADJUSTMENT',
        reasonCode: 'DAMAGED',
        entries: [{ productId: PRODUCT_ID, warehouseId: WAREHOUSE_ID, delta: '-1' }],
      }),
    );
  });
});
