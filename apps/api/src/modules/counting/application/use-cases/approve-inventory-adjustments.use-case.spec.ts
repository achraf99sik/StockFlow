import { describe, expect, it, vi } from 'vitest';
import { ApproveInventoryAdjustmentsUseCase } from './approve-inventory-adjustments.use-case.js';
import type { CountingRepositoryPort } from '@counting/domain/ports/counting.repository.port.js';
import type { CountingAuthorizer } from '@counting/application/services/counting-authorizer.js';

describe('ApproveInventoryAdjustmentsUseCase', () => {
  it('approves count adjustments', async () => {
    const session = {
      id: 'session-id',
      organizationId: 'organization-id',
      warehouseId: 'warehouse-id',
      createdByMemberId: 'creator-id',
      completedByMemberId: 'member-id',
      approvedByMemberId: 'member-id',
      name: 'Count',
      status: 'COMPLETED' as const,
      startedAt: new Date(),
      completedAt: new Date(),
      approvedAt: new Date(),
      cancelReason: null,
      createdAt: new Date(),
      updatedAt: new Date(),
      items: [],
    };
    const repository = {
      approveCount: vi.fn(async () => session),
    } satisfies Pick<CountingRepositoryPort, 'approveCount'>;
    const authorizer = {
      requirePermission: vi.fn(async () => undefined),
    } as unknown as CountingAuthorizer;
    const useCase = new ApproveInventoryAdjustmentsUseCase(
      repository,
      authorizer,
    );

    await expect(
      useCase.execute(
        { organizationId: 'organization-id', memberId: 'member-id' },
        'session-id',
      ),
    ).resolves.toBe(session);
  });
});
