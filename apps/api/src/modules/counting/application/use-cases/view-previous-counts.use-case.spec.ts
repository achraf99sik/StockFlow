import { describe, expect, it, vi } from 'vitest';
import { ViewPreviousCountsUseCase } from './view-previous-counts.use-case.js';
import type { CountingRepositoryPort } from '@counting/domain/ports/counting.repository.port.js';
import type { CountingAuthorizer } from '@counting/application/services/counting-authorizer.js';

describe('ViewPreviousCountsUseCase', () => {
  it('lists previous counts with warehouse filtering', async () => {
    const page = { items: [], total: 0, page: 2, limit: 10 };
    const repository = {
      listPreviousCounts: vi.fn(async () => page),
    } satisfies Pick<CountingRepositoryPort, 'listPreviousCounts'>;
    const authorizer = {
      requirePermission: vi.fn(async () => undefined),
    } as unknown as CountingAuthorizer;
    const useCase = new ViewPreviousCountsUseCase(repository, authorizer);

    await expect(
      useCase.execute(
        { organizationId: 'organization-id', memberId: 'member-id' },
        {
          warehouseId: 'warehouse-id',
          page: 2,
          limit: 10,
        },
      ),
    ).resolves.toBe(page);

    expect(repository.listPreviousCounts).toHaveBeenCalledWith({
      organizationId: 'organization-id',
      warehouseId: 'warehouse-id',
      page: 2,
      limit: 10,
    });
  });
});
