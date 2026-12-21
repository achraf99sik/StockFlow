import { describe, expect, it, vi } from 'vitest';
import { ReviewCountDifferencesUseCase } from './review-count-differences.use-case.js';
import type { CountingRepositoryPort } from '@counting/domain/ports/counting.repository.port.js';
import type { CountingAuthorizer } from '@counting/application/services/counting-authorizer.js';

describe('ReviewCountDifferencesUseCase', () => {
  it('returns reviewed differences', async () => {
    const differences = [
      {
        itemId: 'item-id',
        productId: 'product-id',
        snapshotQuantity: '10',
        countedQuantity: '12',
        difference: '2',
      },
    ];
    const repository = {
      reviewDifferences: vi.fn(async () => differences),
    } satisfies Pick<CountingRepositoryPort, 'reviewDifferences'>;
    const authorizer = {
      requirePermission: vi.fn(async () => undefined),
    } as unknown as CountingAuthorizer;
    const useCase = new ReviewCountDifferencesUseCase(
      repository,
      authorizer,
    );

    await expect(
      useCase.execute(
        { organizationId: 'organization-id', memberId: 'member-id' },
        'session-id',
      ),
    ).resolves.toEqual(differences);
  });
});
