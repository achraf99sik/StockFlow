import { describe, expect, it, vi } from 'vitest';
import { RecordPhysicalQuantitiesUseCase } from './record-physical-quantities.use-case.js';
import type { CountingRepositoryPort } from '@counting/domain/ports/counting.repository.port.js';
import type { CountingAuthorizer } from '@counting/application/services/counting-authorizer.js';

describe('RecordPhysicalQuantitiesUseCase', () => {
  it('records a non-negative count attempt', async () => {
    const attempt = {
      id: 'attempt-id',
      organizationId: 'organization-id',
      inventoryItemId: 'item-id',
      countedByMemberId: 'member-id',
      attemptNumber: 1,
      countedQuantity: '12.500',
      notes: null,
      isAccepted: true,
      countedAt: new Date(),
    };
    const repository = {
      recordAttempt: vi.fn(async () => attempt),
    } satisfies Pick<CountingRepositoryPort, 'recordAttempt'>;
    const authorizer = {
      requirePermission: vi.fn(async () => undefined),
    } as unknown as CountingAuthorizer;
    const useCase = new RecordPhysicalQuantitiesUseCase(
      repository,
      authorizer,
    );

    await expect(
      useCase.execute(
        { organizationId: 'organization-id', memberId: 'member-id' },
        {
          sessionId: 'session-id',
          itemId: 'item-id',
          countedQuantity: 12.5,
        },
      ),
    ).resolves.toBe(attempt);

    expect(repository.recordAttempt).toHaveBeenCalledWith({
      organizationId: 'organization-id',
      sessionId: 'session-id',
      itemId: 'item-id',
      countedByMemberId: 'member-id',
      countedQuantity: '12.5',
      notes: undefined,
    });
  });
});
