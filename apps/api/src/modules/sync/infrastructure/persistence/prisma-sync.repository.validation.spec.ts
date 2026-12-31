import { describe, expect, it, vi } from 'vitest';
import { PrismaSyncRepository } from './prisma-sync.repository.js';

function operationRow(overrides: Record<string, unknown> = {}) {
  return {
    id: 'row-id',
    organizationId: 'organization-id',
    deviceId: 'device-id',
    operationId: 'operation-id',
    operationType: 'CREATE',
    entityType: 'STOCK_MOVEMENT',
    entityId: null,
    payload: {},
    result: null,
    status: 'PENDING',
    baseVersion: null,
    attempts: 0,
    nextRetryAt: new Date(),
    lockedAt: null,
    lockedBy: null,
    clientCreatedAt: null,
    createdAt: new Date(),
    processedAt: null,
    errorMessage: null,
    ...overrides,
  };
}

describe('PrismaSyncRepository validation', () => {
  it('rejects a reused operation ID with a different payload', async () => {
    const prisma = {
      syncOperation: {
        upsert: vi.fn(async () =>
          operationRow({ payload: { quantity: 1 } }),
        ),
      },
    };
    const repository = new PrismaSyncRepository(prisma as never);

    await expect(
      repository.recordOperations({
        organizationId: 'organization-id',
        deviceId: 'device-id',
        operations: [
          {
            operationId: 'operation-id',
            operationType: 'CREATE',
            entityType: 'STOCK_MOVEMENT',
            payload: { quantity: 2 },
          },
        ],
      }),
    ).rejects.toMatchObject({
      code: 'SYNC_IDEMPOTENCY_CONFLICT',
      details: { operationId: 'operation-id' },
    });
  });

  it('returns an existing operation when the payload matches', async () => {
    const row = operationRow({ payload: { quantity: 2 } });
    const prisma = {
      syncOperation: {
        upsert: vi.fn(async () => row),
      },
    };
    const repository = new PrismaSyncRepository(prisma as never);

    const result = await repository.recordOperations({
      organizationId: 'organization-id',
      deviceId: 'device-id',
      operations: [
        {
          operationId: 'operation-id',
          operationType: 'CREATE',
          entityType: 'STOCK_MOVEMENT',
          payload: { quantity: 2 },
        },
      ],
    });

    expect(result).toHaveLength(1);
    expect(result[0]?.operationId).toBe('operation-id');
  });

  it('reports a missing device with its identifier', async () => {
    const prisma = {
      device: { findFirst: vi.fn(async () => null) },
      syncOperation: { groupBy: vi.fn(async () => []) },
    };
    const repository = new PrismaSyncRepository(prisma as never);

    await expect(
      repository.getStatus('organization-id', 'device-id'),
    ).rejects.toMatchObject({
      code: 'SYNC_DEVICE_NOT_FOUND',
      details: { deviceId: 'device-id' },
    });
  });

  it('reports missing or non-conflicted operations when resolving conflicts', async () => {
    const findUnique = vi.fn(
      async (): Promise<ReturnType<typeof operationRow> | null> => null,
    );
    const prisma = {
      syncOperation: {
        findUnique,
        update: vi.fn(),
      },
    };
    const repository = new PrismaSyncRepository(prisma as never);

    await expect(
      repository.resolveConflict('organization-id', 'operation-id', 'REJECTED'),
    ).rejects.toMatchObject({
      code: 'SYNC_OPERATION_NOT_CONFLICTED',
      details: { operationId: 'operation-id' },
    });

    findUnique.mockResolvedValue(operationRow({ status: 'PENDING' }));
    await expect(
      repository.resolveConflict('organization-id', 'operation-id', 'RETRY'),
    ).rejects.toMatchObject({
      code: 'SYNC_OPERATION_NOT_CONFLICTED',
      details: { operationId: 'operation-id', status: 'PENDING' },
    });
    expect(prisma.syncOperation.update).not.toHaveBeenCalled();
  });
});
