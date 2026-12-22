import { describe, expect, it, vi } from 'vitest';
import { InspectSynchronizationStatusUseCase } from './inspect-synchronization-status.use-case.js';
import type { SyncRepositoryPort } from '@sync/domain/ports/sync.repository.port.js';
import type { SyncAuthorizer } from '@sync/application/services/sync-authorizer.js';

describe('InspectSynchronizationStatusUseCase', () => {
  it('returns operation status counts for a device', async () => {
    const status = {
      deviceId: 'device-id',
      lastSyncAt: new Date('2026-01-01T00:00:00.000Z'),
      counts: {
        PENDING: 2,
        PROCESSING: 0,
        ACCEPTED: 5,
        REJECTED: 1,
        CONFLICT: 1,
        RETRY: 0,
        FAILED: 0,
      },
      pending: 2,
      retry: 0,
      conflicted: 1,
      failed: 1,
      accepted: 5,
    };
    const repository = {
      getStatus: vi.fn(async () => status),
    } satisfies Pick<SyncRepositoryPort, 'getStatus'>;
    const authorizer = {
      requirePermission: vi.fn(async () => undefined),
    } as unknown as SyncAuthorizer;
    const useCase = new InspectSynchronizationStatusUseCase(
      repository,
      authorizer,
    );

    await expect(
      useCase.execute(
        { organizationId: 'organization-id', memberId: 'member-id' },
        { deviceId: 'device-id' },
      ),
    ).resolves.toBe(status);

    expect(repository.getStatus).toHaveBeenCalledWith(
      'organization-id',
      'device-id',
    );
    expect(status.conflicted).toBe(1);
    expect(status.lastSyncAt?.toISOString()).toBe(
      '2026-01-01T00:00:00.000Z',
    );
  });
});
