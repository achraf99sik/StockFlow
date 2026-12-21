import { describe, expect, it, vi } from 'vitest';
import { StartInventoryCountUseCase } from './start-inventory-count.use-case.js';
import type { CountingRepositoryPort } from '@counting/domain/ports/counting.repository.port.js';
import type { CountingAuthorizer } from '@counting/application/services/counting-authorizer.js';

describe('StartInventoryCountUseCase', () => {
  it('starts a count and snapshots the warehouse', async () => {
    const session = {
      id: 'session-id',
      organizationId: 'organization-id',
      warehouseId: 'warehouse-id',
      createdByMemberId: 'member-id',
      completedByMemberId: null,
      approvedByMemberId: null,
      name: 'Monthly count',
      status: 'IN_PROGRESS' as const,
      startedAt: new Date(),
      completedAt: null,
      approvedAt: null,
      cancelReason: null,
      createdAt: new Date(),
      updatedAt: new Date(),
      items: [],
    };
    const repository = {
      startCount: vi.fn(async () => session),
    } satisfies Pick<CountingRepositoryPort, 'startCount'>;
    const authorizer = {
      requirePermission: vi.fn(async () => undefined),
    } as unknown as CountingAuthorizer;
    const useCase = new StartInventoryCountUseCase(repository, authorizer);

    await expect(
      useCase.execute(
        { organizationId: 'organization-id', memberId: 'member-id' },
        { warehouseId: 'warehouse-id', name: '  Monthly count  ' },
      ),
    ).resolves.toBe(session);

    expect(repository.startCount).toHaveBeenCalledWith({
      organizationId: 'organization-id',
      warehouseId: 'warehouse-id',
      createdByMemberId: 'member-id',
      name: 'Monthly count',
    });
  });
});
