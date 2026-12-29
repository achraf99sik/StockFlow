import Dexie, { type EntityTable } from 'dexie';
import type { InferSchema, SynchronizePendingOperationsResponseSchema } from '@stockflow/contracts';
import {
  createSyncUuid,
  defaultDeviceName,
  defaultDevicePlatform,
  isFailedOperation,
  syncMetaKey,
  type CachedData,
  type CachedOrganizationData,
  type LocalSyncChange,
  type LocalSyncOperation,
  type SyncChange,
  type SyncMetaRecord,
  type SyncOperationResponse,
} from '../model/sync.forms.js';

type SyncResultUpdate =
  InferSchema<typeof SynchronizePendingOperationsResponseSchema>['results'][number];

export class OfflineDatabase extends Dexie {
  meta!: EntityTable<SyncMetaRecord, 'key'>;
  operations!: EntityTable<LocalSyncOperation, 'operationId'>;
  cachedData!: EntityTable<CachedOrganizationData, 'organizationId'>;
  changes!: EntityTable<LocalSyncChange, 'key'>;

  constructor() {
    super('stockflow-offline');
    this.version(1).stores({
      meta: 'key, organizationId',
      operations:
        'operationId, organizationId, status, [organizationId+createdAt]',
      cachedData: 'organizationId',
      changes: 'key, organizationId, [organizationId+sequence]',
    });
  }
}

export const offlineDb = new OfflineDatabase();

function buildDefaultSyncMeta(organizationId: string): SyncMetaRecord {
  const now = new Date().toISOString();
  return {
    key: syncMetaKey(organizationId),
    organizationId,
    deviceId: createSyncUuid(),
    deviceName: defaultDeviceName(),
    platform: defaultDevicePlatform(),
    deviceRegistered: false,
    lastSyncAt: null,
    lastPulledSequence: null,
    updatedAt: now,
  };
}

export async function ensureSyncMeta(
  organizationId: string,
): Promise<SyncMetaRecord> {
  const key = syncMetaKey(organizationId);
  return offlineDb.transaction('rw', offlineDb.meta, async () => {
    const existing = await offlineDb.meta.get(key);
    if (existing) return existing;
    const created = buildDefaultSyncMeta(organizationId);
    await offlineDb.meta.put(created);
    return created;
  });
}

export async function updateSyncMeta(
  organizationId: string,
  patch: Partial<
    Pick<
      SyncMetaRecord,
      | 'deviceName'
      | 'platform'
      | 'deviceRegistered'
      | 'lastSyncAt'
      | 'lastPulledSequence'
    >
  >,
): Promise<SyncMetaRecord> {
  const existing = await ensureSyncMeta(organizationId);
  const updated: SyncMetaRecord = {
    ...existing,
    ...patch,
    updatedAt: new Date().toISOString(),
  };
  await offlineDb.meta.put(updated);
  return updated;
}

export async function listLocalOperations(
  organizationId: string,
): Promise<LocalSyncOperation[]> {
  const operations = await offlineDb.operations
    .where('organizationId')
    .equals(organizationId)
    .toArray();
  return operations.sort(
    (left, right) =>
      left.createdAt.localeCompare(right.createdAt) ||
      left.operationId.localeCompare(right.operationId),
  );
}

export async function putLocalOperation(
  operation: LocalSyncOperation,
): Promise<LocalSyncOperation> {
  await offlineDb.operations.put(operation);
  return operation;
}

export async function applyServerOperations(
  organizationId: string,
  serverOperations: readonly SyncOperationResponse[],
): Promise<void> {
  if (serverOperations.length === 0) return;
  const now = new Date().toISOString();

  await offlineDb.transaction('rw', offlineDb.operations, async () => {
    for (const serverOperation of serverOperations) {
      const existing = await offlineDb.operations.get(
        serverOperation.operationId,
      );
      if (!existing || existing.organizationId !== organizationId) continue;

      await offlineDb.operations.update(serverOperation.operationId, {
        status: serverOperation.status,
        attempts: serverOperation.attempts,
        nextRetryAt: serverOperation.nextRetryAt,
        errorMessage: serverOperation.errorMessage,
        processedAt: serverOperation.processedAt,
        serverOperationId: serverOperation.id,
        updatedAt: now,
      });
    }
  });
}

export async function applySyncResults(
  organizationId: string,
  results: readonly SyncResultUpdate[],
): Promise<void> {
  if (results.length === 0) return;
  const now = new Date().toISOString();

  await offlineDb.transaction('rw', offlineDb.operations, async () => {
    for (const result of results) {
      const existing = await offlineDb.operations.get(result.operationId);
      if (!existing || existing.organizationId !== organizationId) continue;

      const isRetry = result.status === 'RETRY';
      const fallbackMessage =
        result.status === 'REJECTED'
          ? 'Operation rejected.'
          : result.status === 'CONFLICT'
            ? 'Operation conflicted.'
            : 'Synchronization retry scheduled.';
      const errorMessage =
        result.status === 'ACCEPTED'
          ? null
          : (result.message ?? existing.errorMessage ?? fallbackMessage);

      await offlineDb.operations.update(result.operationId, {
        status: result.status,
        attempts: existing.attempts + 1,
        errorMessage,
        processedAt: isRetry ? null : now,
        nextRetryAt: isRetry
          ? new Date(Date.now() + 30_000).toISOString()
          : existing.nextRetryAt,
        serverEntityId:
          result.serverEntityId ?? existing.serverEntityId,
        updatedAt: now,
      });
    }
  });
}

export async function markFailedOperationsRetry(
  organizationId: string,
): Promise<number> {
  const operations = (await listLocalOperations(organizationId)).filter(
    isFailedOperation,
  );
  if (operations.length === 0) return 0;

  const now = new Date().toISOString();
  await offlineDb.transaction('rw', offlineDb.operations, async () => {
    for (const operation of operations) {
      await offlineDb.operations.update(operation.operationId, {
        status: 'RETRY',
        nextRetryAt: now,
        processedAt: null,
        updatedAt: now,
      });
    }
  });
  return operations.length;
}

export async function getCachedOrganizationData(
  organizationId: string,
): Promise<CachedOrganizationData | null> {
  return (await offlineDb.cachedData.get(organizationId)) ?? null;
}

export async function saveCachedOrganizationData(
  organizationId: string,
  data: CachedData,
): Promise<CachedOrganizationData> {
  const record: CachedOrganizationData = {
    organizationId,
    products: data.products,
    warehouses: data.warehouses,
    stockBalances: data.stockBalances,
    cachedAt: new Date().toISOString(),
  };
  await offlineDb.cachedData.put(record);
  return record;
}

export async function applyPulledChanges(
  organizationId: string,
  response: { changes: readonly SyncChange[]; nextSequence: string },
): Promise<void> {
  const pulledAt = new Date().toISOString();
  const meta = await ensureSyncMeta(organizationId);

  await offlineDb.transaction(
    'rw',
    offlineDb.changes,
    offlineDb.meta,
    async () => {
      if (response.changes.length > 0) {
        const rows: LocalSyncChange[] = response.changes.map((change) => ({
          ...change,
          key: `${organizationId}:${change.id}`,
          organizationId,
          pulledAt,
        }));
        await offlineDb.changes.bulkPut(rows);
      }

      await offlineDb.meta.put({
        ...meta,
        lastPulledSequence: response.nextSequence,
        updatedAt: pulledAt,
      });
    },
  );
}

export async function listLocalChanges(
  organizationId: string,
  limit = 100,
): Promise<LocalSyncChange[]> {
  const rows = await offlineDb.changes
    .where('organizationId')
    .equals(organizationId)
    .toArray();

  rows.sort((left, right) => {
    try {
      const difference = BigInt(right.sequence) - BigInt(left.sequence);
      if (difference > 0n) return 1;
      if (difference < 0n) return -1;
      return 0;
    } catch {
      return right.sequence.localeCompare(left.sequence);
    }
  });

  return limit > 0 ? rows.slice(0, limit) : rows;
}

export async function clearOfflineDatabase(): Promise<void> {
  await offlineDb.transaction(
    'rw',
    offlineDb.meta,
    offlineDb.operations,
    offlineDb.cachedData,
    offlineDb.changes,
    async () => {
      await Promise.all([
        offlineDb.meta.clear(),
        offlineDb.operations.clear(),
        offlineDb.cachedData.clear(),
        offlineDb.changes.clear(),
      ]);
    },
  );
}
