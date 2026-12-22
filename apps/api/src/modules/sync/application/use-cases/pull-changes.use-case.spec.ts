import { describe, expect, it, vi } from 'vitest';
import { PullChangesUseCase } from './pull-changes.use-case.js';
import type { SyncRepositoryPort } from '@sync/domain/ports/sync.repository.port.js';
import type { SyncAuthorizer } from '@sync/application/services/sync-authorizer.js';

describe('PullChangesUseCase', () => {
  it('pulls changes after an acknowledged sequence', async () => {
    const result = {
      changes: [],
      nextSequence: 12n,
    };
    const repository = {
      pullChanges: vi.fn(async () => result),
    } satisfies Pick<SyncRepositoryPort, 'pullChanges'>;
    const authorizer = {
      requirePermission: vi.fn(async () => undefined),
    } as unknown as SyncAuthorizer;
    const useCase = new PullChangesUseCase(repository, authorizer);

    await expect(
      useCase.execute(
        { organizationId: 'organization-id', memberId: 'member-id' },
        { afterSequence: 11, limit: 50 },
      ),
    ).resolves.toBe(result);

    expect(repository.pullChanges).toHaveBeenCalledWith(
      'organization-id',
      11n,
      50,
    );
  });
});
