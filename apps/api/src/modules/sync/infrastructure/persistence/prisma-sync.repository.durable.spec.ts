import { describe, expect, it, vi } from 'vitest';
import { PrismaSyncRepository } from './prisma-sync.repository.js';

describe('PrismaSyncRepository durable operations', () => {
  it('upserts operations by organization and client operation ID', async () => {
    const upsert = vi.fn(async ({ where }) => ({
      id: 'row-id',
      organizationId: where.organizationId_operationId.organizationId,
      deviceId: 'device-id',
      operationId: where.organizationId_operationId.operationId,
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
    }));
    const prisma = {
      syncOperation: { upsert },
    };
    const repository = new PrismaSyncRepository(prisma as never);

    await repository.recordOperations({
      organizationId: 'organization-id',
      deviceId: 'device-id',
      operations: [
        {
          operationId: 'operation-id',
          operationType: 'CREATE',
          entityType: 'STOCK_MOVEMENT',
          payload: {},
        },
      ],
    });

    expect(upsert).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          organizationId_operationId: {
            organizationId: 'organization-id',
            operationId: 'operation-id',
          },
        },
        update: {},
      }),
    );
  });
});
