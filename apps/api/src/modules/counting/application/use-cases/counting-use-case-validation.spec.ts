import { describe, expect, it, vi } from 'vitest';
import { StartInventoryCountUseCase } from './start-inventory-count.use-case.js';
import { RecordPhysicalQuantitiesUseCase } from './record-physical-quantities.use-case.js';
import type { CountingRepositoryPort } from '@counting/domain/ports/counting.repository.port.js';
import type { CountingAuthorizer } from '@counting/application/services/counting-authorizer.js';

const context = { organizationId: 'organization-id', memberId: 'member-id' };
const authorizer = {
  requirePermission: vi.fn(async () => undefined),
} as unknown as CountingAuthorizer;

describe('counting use case validation', () => {
  it('requires a non-empty count name', async () => {
    const repository = {
      startCount: vi.fn(async () => ({}) as never),
    } satisfies Pick<CountingRepositoryPort, 'startCount'>;
    const useCase = new StartInventoryCountUseCase(repository, authorizer);

    await expect(
      useCase.execute(context, { warehouseId: 'warehouse-id', name: '   ' }),
    ).rejects.toMatchObject({
      code: 'COUNTING_NAME_REQUIRED',
    });
    expect(repository.startCount).not.toHaveBeenCalled();
  });

  it('rejects negative or overly precise physical quantities', async () => {
    const repository = {
      recordAttempt: vi.fn(async () => ({}) as never),
    } satisfies Pick<CountingRepositoryPort, 'recordAttempt'>;
    const useCase = new RecordPhysicalQuantitiesUseCase(
      repository,
      authorizer,
    );
    const base = {
      sessionId: 'session-id',
      itemId: 'item-id',
      countedQuantity: 1,
    };

    await expect(
      useCase.execute(context, { ...base, countedQuantity: -1 }),
    ).rejects.toMatchObject({
      code: 'COUNTING_QUANTITY_INVALID',
      details: { countedQuantity: -1 },
    });
    await expect(
      useCase.execute(context, { ...base, countedQuantity: 1.2345 }),
    ).rejects.toMatchObject({
      code: 'COUNTING_QUANTITY_INVALID',
      details: { countedQuantity: 1.2345 },
    });
    await expect(
      useCase.execute(context, {
        ...base,
        countedQuantity: Number.POSITIVE_INFINITY,
      }),
    ).rejects.toMatchObject({
      code: 'COUNTING_QUANTITY_INVALID',
    });
    expect(repository.recordAttempt).not.toHaveBeenCalled();
  });
});
