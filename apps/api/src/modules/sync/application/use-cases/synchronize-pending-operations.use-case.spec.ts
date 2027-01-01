import { describe, expect, it, vi } from 'vitest';
import { SynchronizePendingOperationsUseCase } from './synchronize-pending-operations.use-case.js';
import type { SyncRepositoryPort } from '@sync/domain/ports/sync.repository.port.js';
import type { InventoryRepositoryPort } from '@inventory/domain/ports/inventory.repository.port.js';
import type { SyncAuthorizer } from '@sync/application/services/sync-authorizer.js';

describe('SynchronizePendingOperationsUseCase', () => {
  it('processes a pending receipt operation and records a change', async () => {
    const operation = {
      id: 'row-id',
      organizationId: 'organization-id',
      deviceId: 'device-id',
      operationId: 'operation-id',
      operationType: 'CREATE' as const,
      entityType: 'STOCK_MOVEMENT' as const,
      entityId: null,
      payload: {
        type: 'RECEIPT',
        productId: '123e4567-e89b-42d3-a456-426614174001',
        warehouseId: '123e4567-e89b-42d3-a456-426614174002',
        quantity: 5,
        idempotencyKey: 'receipt-1',
      },
      result: null,
      status: 'PROCESSING' as const,
      baseVersion: null,
      attempts: 1,
      nextRetryAt: new Date(),
      lockedAt: new Date(),
      lockedBy: 'worker-id',
      clientCreatedAt: new Date(),
      createdAt: new Date(),
      processedAt: null,
      errorMessage: null,
    };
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
      appendChange: vi.fn(async () => ({
        id: 'change-id',
        organizationId: 'organization-id',
        sequence: 1n,
        entityType: 'STOCK_MOVEMENT' as const,
        entityId: 'movement-id',
        changeType: 'UPSERT' as const,
        payload: {},
        createdAt: new Date(),
      })),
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
      postMovement: vi.fn(async () => ({
        id: 'movement-id',
        organizationId: 'organization-id',
        createdByMemberId: 'member-id',
        inventorySessionId: null,
        reversalOfId: null,
        reversedById: null,
        type: 'RECEIPT' as const,
        reasonCode: null,
        reversalReason: null,
        reference: null,
        notes: null,
        idempotencyKey: 'receipt-1',
        occurredAt: new Date(),
        createdAt: new Date(),
        entries: [],
      })),
    } satisfies Pick<InventoryRepositoryPort, 'postMovement'>;
    const authorizer = {
      requirePermission: vi.fn(async () => undefined),
    } as unknown as SyncAuthorizer;
    const useCase = new SynchronizePendingOperationsUseCase(
      syncRepository,
      inventoryRepository,
      authorizer,
    );

    const result = await useCase.execute(
      { organizationId: 'organization-id', memberId: 'member-id' },
      { deviceId: 'device-id' },
    );

    expect(result.results).toEqual([
      {
        operationId: 'operation-id',
        status: 'ACCEPTED',
        serverEntityId: 'movement-id',
      },
    ]);
    expect(syncRepository.markOperationAccepted).toHaveBeenCalledOnce();
    expect(syncRepository.appendChange).toHaveBeenCalledWith(
      'organization-id',
      'STOCK_MOVEMENT',
      'movement-id',
      'UPSERT',
      expect.any(Object),
      'operation-id',
    );
  });

  it('marks transient server failures for retry', async () => {
    const operation = {
      id: 'row-id',
      organizationId: 'organization-id',
      deviceId: 'device-id',
      operationId: 'operation-id',
      operationType: 'CREATE' as const,
      entityType: 'STOCK_MOVEMENT' as const,
      entityId: null,
      payload: {
        type: 'RECEIPT',
        productId: '123e4567-e89b-42d3-a456-426614174001',
        warehouseId: '123e4567-e89b-42d3-a456-426614174002',
        quantity: 5,
        idempotencyKey: 'receipt-1',
      },
      result: null,
      status: 'PROCESSING' as const,
      baseVersion: null,
      attempts: 1,
      nextRetryAt: new Date(),
      lockedAt: new Date(),
      lockedBy: 'worker-id',
      clientCreatedAt: new Date(),
      createdAt: new Date(),
      processedAt: null,
      errorMessage: null,
    };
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
      appendChange: vi.fn(async () => ({
        id: 'change-id',
        organizationId: 'organization-id',
        sequence: 1n,
        entityType: 'STOCK_MOVEMENT' as const,
        entityId: 'movement-id',
        changeType: 'UPSERT' as const,
        payload: {},
        createdAt: new Date(),
      })),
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
      postMovement: vi.fn(async () => {
        throw new Error('Server temporarily unavailable');
      }),
    } satisfies Pick<InventoryRepositoryPort, 'postMovement'>;
    const authorizer = {
      requirePermission: vi.fn(async () => undefined),
    } as unknown as SyncAuthorizer;
    const useCase = new SynchronizePendingOperationsUseCase(
      syncRepository,
      inventoryRepository,
      authorizer,
    );

    const result = await useCase.execute(
      { organizationId: 'organization-id', memberId: 'member-id' },
      { deviceId: 'device-id' },
    );

    expect(result.results[0].status).toBe('RETRY');
    expect(syncRepository.markOperationRetry).toHaveBeenCalledWith(
      'organization-id',
      'operation-id',
      'Server temporarily unavailable',
    );
  });
});
