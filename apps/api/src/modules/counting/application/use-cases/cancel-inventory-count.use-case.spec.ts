import { describe, expect, it, vi } from 'vitest';
import { CancelInventoryCountUseCase } from './cancel-inventory-count.use-case.js';
import type { CountingRepositoryPort } from '@counting/domain/ports/counting.repository.port.js';
import type { CountingAuthorizer } from '@counting/application/services/counting-authorizer.js';

describe('CancelInventoryCountUseCase', () => {
  it('cancels an active count', async () => {
    const session = {
      id: 'session-id',
      organizationId: 'organization-id',
      warehouseId: 'warehouse-id',
      createdByMemberId: 'creator-id',
      completedByMemberId: 'member-id',
      approvedByMemberId: null,
      name: 'Count',
      status: 'CANCELLED' as const,
      startedAt: new Date(),
      completedAt: new Date(),
      approvedAt: null,
      cancelReason: 'No longer needed',
      createdAt: new Date(),
      updatedAt: new Date(),
      items: [],
    };
    const repository = {
      cancelCount: vi.fn(async () => session),
    } satisfies Pick<CountingRepositoryPort, 'cancelCount'>;
    const authorizer = {
      requirePermission: vi.fn(async () => undefined),
    } as unknown as CountingAuthorizer;
    const useCase = new CancelInventoryCountUseCase(repository, authorizer);

    await expect(
      useCase.execute(
        { organizationId: 'organization-id', memberId: 'member-id' },
        'session-id',
        '  No longer needed  ',
      ),
    ).resolves.toBe(session);

    expect(repository.cancelCount).toHaveBeenCalledWith({
      organizationId: 'organization-id',
      sessionId: 'session-id',
      cancelledByMemberId: 'member-id',
      reason: 'No longer needed',
    });
  });
});
