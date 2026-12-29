import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import {
  applyPulledChanges,
  applyServerOperations,
  applySyncResults,
  clearOfflineDatabase,
  ensureSyncMeta,
  getCachedOrganizationData,
  listLocalChanges,
  listLocalOperations,
  markFailedOperationsRetry,
  putLocalOperation,
  saveCachedOrganizationData,
  updateSyncMeta,
} from './offline.db.js';
import type {
  LocalSyncOperation,
  SyncOperationResponse,
} from '../model/sync.forms.js';

const organizationA = '0190f1b2-0000-7000-8000-000000000001';
const organizationB = '0190f1b2-0000-7000-8000-000000000002';
const baseTime = '2026-02-01T09:00:00.000Z';

function buildOperation(
  operationId: string,
  overrides: Partial<LocalSyncOperation> = {},
): LocalSyncOperation {
  return {
    operationId,
    organizationId: organizationA,
    deviceId: '0190f1b2-0000-7000-8000-000000000099',
    operationType: 'CREATE',
    entityType: 'STOCK_MOVEMENT',
    entityId: null,
    payload: {
      type: 'RECEIPT',
      productId: '0190f1b2-0000-7000-8000-000000000020',
      warehouseId: '0190f1b2-0000-7000-8000-000000000030',
      quantity: 1,
      idempotencyKey: operationId,
    },
    baseVersion: null,
    clientCreatedAt: baseTime,
    status: 'PENDING',
    attempts: 0,
    nextRetryAt: null,
    createdAt: baseTime,
    updatedAt: baseTime,
    processedAt: null,
    errorMessage: null,
    serverOperationId: null,
    serverEntityId: null,
    ...overrides,
  };
}

describe('offline database', () => {
  beforeEach(async () => {
    await clearOfflineDatabase();
  });

  afterEach(async () => {
    await clearOfflineDatabase();
  });

  it('creates stable device identity per organization', async () => {
    const first = await ensureSyncMeta(organizationA);
    const second = await ensureSyncMeta(organizationA);
    const otherOrganization = await ensureSyncMeta(organizationB);

    expect(second.deviceId).toBe(first.deviceId);
    expect(otherOrganization.deviceId).not.toBe(first.deviceId);
    expect(first.deviceRegistered).toBe(false);

    const updated = await updateSyncMeta(organizationA, {
      deviceRegistered: true,
      lastSyncAt: baseTime,
    });
    expect(updated).toMatchObject({
      deviceId: first.deviceId,
      deviceRegistered: true,
      lastSyncAt: baseTime,
    });
  });

  it('persists cached reference data per organization', async () => {
    await saveCachedOrganizationData(organizationA, {
      products: [],
      warehouses: [],
      stockBalances: [],
    });
    await saveCachedOrganizationData(organizationB, {
      products: [],
      warehouses: [],
      stockBalances: [],
    });

    const cached = await getCachedOrganizationData(organizationA);
    expect(cached?.organizationId).toBe(organizationA);
    expect(cached?.products).toEqual([]);
    expect(cached?.cachedAt).toBeTruthy();
  });

  it('stores operations durably and applies synchronization results', async () => {
    await putLocalOperation(
      buildOperation('0190f1b2-0000-7000-8000-000000000010', {
        createdAt: '2026-02-01T10:00:00.000Z',
      }),
    );
    await putLocalOperation(
      buildOperation('0190f1b2-0000-7000-8000-000000000011', {
        createdAt: '2026-02-01T09:00:00.000Z',
      }),
    );
    await putLocalOperation(
      buildOperation('0190f1b2-0000-7000-8000-000000000012', {
        organizationId: organizationB,
      }),
    );

    const operations = await listLocalOperations(organizationA);
    expect(operations.map((operation) => operation.operationId)).toEqual([
      '0190f1b2-0000-7000-8000-000000000011',
      '0190f1b2-0000-7000-8000-000000000010',
    ]);

    await applySyncResults(organizationA, [
      {
        operationId: '0190f1b2-0000-7000-8000-000000000010',
        status: 'ACCEPTED',
      },
      {
        operationId: '0190f1b2-0000-7000-8000-000000000011',
        status: 'CONFLICT',
        message: 'Insufficient stock.',
      },
    ]);

    const updated = await listLocalOperations(organizationA);
    expect(updated[0]).toMatchObject({
      status: 'CONFLICT',
      errorMessage: 'Insufficient stock.',
      attempts: 1,
    });
    expect(updated[0]?.processedAt).toBeTruthy();
    expect(updated[1]).toMatchObject({
      status: 'ACCEPTED',
      errorMessage: null,
      attempts: 1,
    });
  });

  it('applies server operation metadata and retries failed operations', async () => {
    const operationId = '0190f1b2-0000-7000-8000-000000000010';
    await putLocalOperation(buildOperation(operationId, { status: 'REJECTED' }));

    const serverOperation: SyncOperationResponse = {
      id: '0190f1b2-0000-7000-8000-000000000050',
      operationId,
      operationType: 'CREATE',
      entityType: 'STOCK_MOVEMENT',
      entityId: null,
      status: 'REJECTED',
      attempts: 2,
      nextRetryAt: baseTime,
      createdAt: baseTime,
      processedAt: baseTime,
      errorMessage: 'Invalid payload.',
    };
    await applyServerOperations(organizationA, [serverOperation]);

    expect((await listLocalOperations(organizationA))[0]).toMatchObject({
      status: 'REJECTED',
      attempts: 2,
      errorMessage: 'Invalid payload.',
      serverOperationId: serverOperation.id,
    });

    expect(await markFailedOperationsRetry(organizationA)).toBe(1);
    expect((await listLocalOperations(organizationA))[0]).toMatchObject({
      status: 'RETRY',
      processedAt: null,
    });
  });

  it('persists pulled changes and advances the incremental cursor', async () => {
    await ensureSyncMeta(organizationA);
    await applyPulledChanges(organizationA, {
      changes: [
        {
          id: '0190f1b2-0000-7000-8000-000000000070',
          sequence: '2',
          entityType: 'PRODUCT',
          entityId: '0190f1b2-0000-7000-8000-000000000020',
          changeType: 'UPSERT',
          payload: { name: 'Widget' },
          createdAt: baseTime,
        },
        {
          id: '0190f1b2-0000-7000-8000-000000000071',
          sequence: '10',
          entityType: 'WAREHOUSE',
          entityId: '0190f1b2-0000-7000-8000-000000000030',
          changeType: 'DELETE',
          payload: null,
          createdAt: baseTime,
        },
      ],
      nextSequence: '10',
    });

    const changes = await listLocalChanges(organizationA);
    expect(changes.map((change) => change.sequence)).toEqual(['10', '2']);
    expect((await ensureSyncMeta(organizationA)).lastPulledSequence).toBe('10');
  });
});
