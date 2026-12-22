import { describe, expect, it, vi } from 'vitest';
import { RecordOfflineOperationsUseCase } from './record-offline-operations.use-case.js';
import type { SyncRepositoryPort } from '@sync/domain/ports/sync.repository.port.js';
import type { SyncAuthorizer } from '@sync/application/services/sync-authorizer.js';

describe('RecordOfflineOperationsUseCase', () => {
  it('registers the device and records durable offline operations', async () => {
    const repository = {
      ensureDevice: vi.fn(async () => ({
        id: 'device-id',
        organizationId: 'organization-id',
        memberId: 'member-id',
        name: 'Warehouse tablet',
        platform: 'web',
        lastSyncAt: null,
        revokedAt: null,
        createdAt: new Date(),
        updatedAt: new Date(),
      })),
      recordOperations: vi.fn(async () => []),
    } satisfies Pick<
      SyncRepositoryPort,
      'ensureDevice' | 'recordOperations'
    >;
    const authorizer = {
      requirePermission: vi.fn(async () => undefined),
    } as unknown as SyncAuthorizer;
    const useCase = new RecordOfflineOperationsUseCase(
      repository,
      authorizer,
    );

    await useCase.execute(
      { organizationId: 'organization-id', memberId: 'member-id' },
      {
        deviceId: 'device-id',
        deviceName: 'Warehouse tablet',
        platform: 'web',
        operations: [
          {
            operationId: 'operation-id',
            operationType: 'CREATE',
            entityType: 'STOCK_MOVEMENT',
            payload: {
              type: 'RECEIPT',
              productId: 'product-id',
              warehouseId: 'warehouse-id',
              quantity: 5,
              idempotencyKey: 'receipt-1',
            },
          },
        ],
      },
    );

    expect(repository.ensureDevice).toHaveBeenCalledWith({
      organizationId: 'organization-id',
      memberId: 'member-id',
      deviceId: 'device-id',
      name: 'Warehouse tablet',
      platform: 'web',
    });
    expect(repository.recordOperations).toHaveBeenCalledOnce();
  });
});
