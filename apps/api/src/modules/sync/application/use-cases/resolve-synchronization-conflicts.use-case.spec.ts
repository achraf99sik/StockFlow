import { describe, expect, it, vi } from 'vitest';
import { ResolveSynchronizationConflictsUseCase } from './resolve-synchronization-conflicts.use-case.js';
import type { SyncRepositoryPort } from '@sync/domain/ports/sync.repository.port.js';
import type { SyncAuthorizer } from '@sync/application/services/sync-authorizer.js';

describe('ResolveSynchronizationConflictsUseCase', () => {
  it('explicitly resolves a conflict by retrying it', async () => {
    const operation = {
      id: 'row-id',
      organizationId: 'organization-id',
      deviceId: 'device-id',
      operationId: 'operation-id',
      operationType: 'CREATE' as const,
      entityType: 'STOCK_MOVEMENT' as const,
      entityId: null,
      payload: {},
      result: null,
      status: 'RETRY' as const,
      baseVersion: null,
      attempts: 1,
      nextRetryAt: new Date(),
      lockedAt: null,
      lockedBy: null,
      clientCreatedAt: null,
      createdAt: new Date(),
      processedAt: null,
      errorMessage: null,
    };
    const repository = {
      resolveConflict: vi.fn(async () => operation),
    } satisfies Pick<SyncRepositoryPort, 'resolveConflict'>;
    const authorizer = {
      requirePermission: vi.fn(async () => undefined),
    } as unknown as SyncAuthorizer;
    const useCase = new ResolveSynchronizationConflictsUseCase(
      repository,
      authorizer,
    );

    await expect(
      useCase.execute(
        { organizationId: 'organization-id', memberId: 'member-id' },
        { operationId: 'operation-id', resolution: 'RETRY' },
      ),
    ).resolves.toBe(operation);

    expect(repository.resolveConflict).toHaveBeenCalledWith(
      'organization-id',
      'operation-id',
      'RETRY',
    );
  });
});
