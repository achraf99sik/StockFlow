import { describe, expect, it, vi } from 'vitest';
import { RetryFailedOperationsUseCase } from './retry-failed-operations.use-case.js';
import type { SyncRepositoryPort } from '@sync/domain/ports/sync.repository.port.js';
import type { SyncAuthorizer } from '@sync/application/services/sync-authorizer.js';

describe('RetryFailedOperationsUseCase', () => {
  it('requeues rejected and failed operations for a device', async () => {
    const repository = {
      retryFailed: vi.fn(async () => 3),
    } satisfies Pick<SyncRepositoryPort, 'retryFailed'>;
    const authorizer = {
      requirePermission: vi.fn(async () => undefined),
    } as unknown as SyncAuthorizer;
    const useCase = new RetryFailedOperationsUseCase(
      repository,
      authorizer,
    );

    await expect(
      useCase.execute(
        { organizationId: 'organization-id', memberId: 'member-id' },
        { deviceId: 'device-id' },
      ),
    ).resolves.toBe(3);

    expect(repository.retryFailed).toHaveBeenCalledWith(
      'organization-id',
      'device-id',
    );
  });
});
