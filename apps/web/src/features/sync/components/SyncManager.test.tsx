import { API_PREFIX } from '@stockflow/contracts';
import { configureStore } from '@reduxjs/toolkit';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { HttpResponse, http } from 'msw';
import { Provider } from 'react-redux';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { sessionSlice } from '@auth/index.js';
import { configureApiClient } from '@shared/api/index.js';
import { server } from '@test/setup.js';
import {
  clearOfflineDatabase,
  ensureSyncMeta,
  putLocalOperation,
  saveCachedOrganizationData,
  updateSyncMeta,
} from '../db/offline.db.js';
import type {
  CachedData,
  LocalSyncOperation,
  SyncOperationResponse,
} from '../model/sync.forms.js';
import { SyncManager } from './SyncManager.js';

const API_BASE = `http://localhost:3000${API_PREFIX}`;
const organizationId = '0190f1b2-0000-7000-8000-000000000001';
const memberId = '0190f1b2-0000-7000-8000-000000000002';
const productId = '0190f1b2-0000-7000-8000-000000000020';
const warehouseId = '0190f1b2-0000-7000-8000-000000000030';
const baseTime = '2026-02-01T09:00:00.000Z';

const product = {
  id: productId,
  categoryId: null,
  sku: 'SKU-001',
  name: 'Widget',
  description: null,
  unit: 'PIECE' as const,
  reorderLevel: null,
  unitCost: null,
  isActive: true,
  version: 0,
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
  deletedAt: null,
  barcodes: [],
};

const warehouse = {
  id: warehouseId,
  code: 'MAIN',
  name: 'Main Warehouse',
  description: null,
  isActive: true,
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
  deletedAt: null,
};

const cachedData: CachedData = {
  products: [product],
  warehouses: [warehouse],
  stockBalances: [
    {
      id: '0190f1b2-0000-7000-8000-000000000040',
      productId,
      warehouseId,
      productSku: product.sku,
      productName: product.name,
      productUnit: product.unit,
      warehouseCode: warehouse.code,
      warehouseName: warehouse.name,
      quantity: '10',
      reorderLevel: null,
      version: 0,
      updatedAt: baseTime,
    },
  ],
};

function buildOperation(
  overrides: Partial<LocalSyncOperation> = {},
): LocalSyncOperation {
  const operationId =
    overrides.operationId ?? '0190f1b2-0000-7000-8000-000000000010';
  return {
    operationId,
    organizationId,
    deviceId: '0190f1b2-0000-7000-8000-000000000099',
    operationType: 'CREATE',
    entityType: 'STOCK_MOVEMENT',
    entityId: null,
    payload: {
      type: 'RECEIPT',
      productId,
      warehouseId,
      quantity: 5,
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

function buildServerOperation(
  operation: LocalSyncOperation,
  overrides: Partial<SyncOperationResponse> = {},
): SyncOperationResponse {
  return {
    id: '0190f1b2-0000-7000-8000-000000000050',
    operationId: operation.operationId,
    operationType: operation.operationType,
    entityType: operation.entityType,
    entityId: operation.entityId,
    status: operation.status,
    attempts: operation.attempts,
    nextRetryAt: baseTime,
    createdAt: baseTime,
    processedAt: null,
    errorMessage: null,
    ...overrides,
  };
}

function statusResponse(overrides: Record<string, unknown> = {}) {
  return {
    deviceId: '0190f1b2-0000-7000-8000-000000000099',
    lastSyncAt: baseTime,
    counts: {
      PENDING: 0,
      PROCESSING: 0,
      ACCEPTED: 1,
      REJECTED: 0,
      CONFLICT: 0,
      RETRY: 0,
      FAILED: 0,
    },
    pending: 0,
    retry: 0,
    conflicted: 0,
    failed: 0,
    accepted: 1,
    ...overrides,
  };
}

function renderSyncManager(permissions: string[]) {
  configureApiClient({
    baseUrl: API_BASE,
    getAccessToken: () => 'access-token',
  });

  const store = configureStore({
    reducer: { session: sessionSlice.reducer },
    preloadedState: {
      session: {
        accessToken: 'access-token',
        refreshToken: 'refresh-token',
        activeOrgId: organizationId,
        memberships: [
          {
            organizationId,
            memberId,
            roles: ['TEST'],
            permissions,
          },
        ],
        status: 'authenticated' as const,
      },
    },
  });
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });

  return render(
    <Provider store={store}>
      <QueryClientProvider client={queryClient}>
        <SyncManager />
      </QueryClientProvider>
    </Provider>,
  );
}

function sectionFor(heading: string): HTMLElement {
  return screen.getByRole('heading', { name: heading }).closest('section')!;
}

describe('SyncManager', () => {
  beforeEach(async () => {
    await clearOfflineDatabase();
  });

  afterEach(async () => {
    await clearOfflineDatabase();
    Reflect.deleteProperty(navigator, 'onLine');
  });

  it('queues an offline stock movement and synchronizes it with the server', async () => {
    const user = userEvent.setup();
    await ensureSyncMeta(organizationId);
    await saveCachedOrganizationData(organizationId, cachedData);

    let recordBody: Record<string, unknown> = {};
    let synchronizeBody: Record<string, unknown> = {};
    let statusRequested = false;
    let queuedOperation: LocalSyncOperation | null = null;

    server.use(
      http.post(`${API_BASE}/sync/operations`, async ({ request }) => {
        recordBody = (await request.json()) as Record<string, unknown>;
        const operations = recordBody.operations as Array<
          Record<string, unknown>
        >;
        const first = operations[0]!;
        queuedOperation = buildOperation({
          operationId: String(first.operationId),
          entityType: first.entityType as LocalSyncOperation['entityType'],
          operationType:
            first.operationType as LocalSyncOperation['operationType'],
          payload: first.payload as Record<string, unknown>,
          clientCreatedAt: String(first.clientCreatedAt),
        });
        return HttpResponse.json(
          [buildServerOperation(queuedOperation)],
          { status: 201 },
        );
      }),
      http.post(`${API_BASE}/sync/synchronize`, async ({ request }) => {
        synchronizeBody = (await request.json()) as Record<string, unknown>;
        return HttpResponse.json({
          deviceId: synchronizeBody.deviceId,
          results: [
            {
              operationId: queuedOperation?.operationId,
              status: 'ACCEPTED',
              serverEntityId: '0190f1b2-0000-7000-8000-000000000060',
            },
          ],
        });
      }),
      http.get(`${API_BASE}/sync/status`, () => {
        statusRequested = true;
        return HttpResponse.json(statusResponse());
      }),
    );

    renderSyncManager(['sync.read', 'sync.write']);

    const formSection = sectionFor('Record stock movement offline');
    await within(formSection).findByRole('option', {
      name: 'Widget (SKU-001)',
    });
    await user.selectOptions(
      within(formSection).getByLabelText('Product'),
      productId,
    );
    await user.selectOptions(
      within(formSection).getByLabelText('Warehouse'),
      warehouseId,
    );
    await user.type(within(formSection).getByLabelText('Quantity'), '3');
    await user.type(
      within(formSection).getByLabelText('Reference'),
      'OFFLINE-1',
    );
    await user.click(
      within(formSection).getByRole('button', {
        name: 'Queue offline movement',
      }),
    );

    expect(
      await within(formSection).findByText(
        'Offline stock movement saved. Synchronize when online to post it.',
      ),
    ).toBeInTheDocument();

    const queueSection = sectionFor('Offline operation queue');
    expect(
      await within(queueSection).findByRole('cell', { name: 'Pending' }),
    ).toBeInTheDocument();
    expect(
      within(queueSection).getByRole('cell', {
        name: 'Receipt · Widget (SKU-001) · 3 Piece · Main Warehouse (MAIN)',
      }),
    ).toBeInTheDocument();

    const statusSection = sectionFor('Synchronization status');
    await user.click(
      within(statusSection).getByRole('button', { name: 'Synchronize now' }),
    );

    await waitFor(() => {
      expect(recordBody.operations).toHaveLength(1);
    });
    expect(recordBody).toMatchObject({
      deviceName: 'StockFlow Web',
      platform: 'web',
    });
    const firstOperation = (
      recordBody.operations as Array<Record<string, unknown>>
    )[0]!;
    expect(firstOperation).toMatchObject({
      operationType: 'CREATE',
      entityType: 'STOCK_MOVEMENT',
      payload: {
        type: 'RECEIPT',
        productId,
        warehouseId,
        quantity: 3,
        reference: 'OFFLINE-1',
      },
    });
    expect(
      (firstOperation.payload as Record<string, unknown>).idempotencyKey,
    ).toBe(firstOperation.operationId);
    await waitFor(() => {
      expect(synchronizeBody.deviceId).toBe(recordBody.deviceId);
    });

    expect(
      await within(statusSection).findByText(
        'Synchronization complete: 1 accepted.',
      ),
    ).toBeInTheDocument();
    expect(
      await within(queueSection).findByRole('cell', { name: 'Synced' }),
    ).toBeInTheDocument();
    await waitFor(() => {
      expect(statusRequested).toBe(true);
    });
    expect(
      await within(statusSection).findByText('Server status'),
    ).toBeInTheDocument();
  });

  it('resolves conflicts and pulls incremental changes with a persisted cursor', async () => {
    const user = userEvent.setup();
    const meta = await ensureSyncMeta(organizationId);
    await updateSyncMeta(organizationId, { deviceRegistered: true });
    await saveCachedOrganizationData(organizationId, cachedData);
    const conflictOperation = buildOperation({
      operationId: '0190f1b2-0000-7000-8000-000000000010',
      status: 'CONFLICT',
      attempts: 1,
      errorMessage: 'Insufficient stock.',
    });
    await putLocalOperation(conflictOperation);

    let resolutionBody: Record<string, unknown> = {};
    let resolvePath: string | null = null;
    const pullAfterValues: string[] = [];

    server.use(
      http.get(`${API_BASE}/sync/status`, () =>
        HttpResponse.json(
          statusResponse({
            deviceId: meta.deviceId,
            accepted: 0,
            conflicted: 1,
            counts: {
              PENDING: 0,
              PROCESSING: 0,
              ACCEPTED: 0,
              REJECTED: 0,
              CONFLICT: 1,
              RETRY: 0,
              FAILED: 0,
            },
          }),
        ),
      ),
      http.post(
        `${API_BASE}/sync/operations/:operationId/resolve`,
        async ({ request, params }) => {
          resolvePath = new URL(request.url).pathname;
          resolutionBody = (await request.json()) as Record<string, unknown>;
          return HttpResponse.json(
            buildServerOperation(conflictOperation, {
              operationId: String(params.operationId),
              status: 'RETRY',
              attempts: 2,
            }),
          );
        },
      ),
      http.get(`${API_BASE}/sync/changes`, ({ request }) => {
        const after = new URL(request.url).searchParams.get('after') ?? '0';
        pullAfterValues.push(after);
        if (after === '0') {
          return HttpResponse.json({
            changes: [
              {
                id: '0190f1b2-0000-7000-8000-000000000070',
                sequence: '5',
                entityType: 'PRODUCT',
                entityId: productId,
                changeType: 'UPSERT',
                payload: { name: 'Widget', sku: 'SKU-001' },
                createdAt: baseTime,
              },
            ],
            nextSequence: '5',
          });
        }
        return HttpResponse.json({ changes: [], nextSequence: after });
      }),
    );

    renderSyncManager(['sync.read', 'sync.write']);

    const queueSection = sectionFor('Offline operation queue');
    expect(
      await within(queueSection).findByRole('cell', { name: 'Conflict' }),
    ).toBeInTheDocument();
    expect(
      within(queueSection).getByText(/Insufficient stock\./),
    ).toBeInTheDocument();

    await user.click(
      within(queueSection).getByRole('button', {
        name: `Retry conflicted operation ${conflictOperation.operationId}`,
      }),
    );

    await waitFor(() => {
      expect(resolvePath).toBe(
        `${API_PREFIX}/sync/operations/${conflictOperation.operationId}/resolve`,
      );
    });
    expect(resolutionBody).toEqual({ resolution: 'RETRY' });
    expect(
      await within(queueSection).findByText(
        'Conflict resolved: operation will be retried.',
      ),
    ).toBeInTheDocument();
    expect(
      await within(queueSection).findByRole('cell', {
        name: 'Retry scheduled',
      }),
    ).toBeInTheDocument();

    const feedSection = sectionFor('Change feed');
    await user.click(
      await within(feedSection).findByRole('button', { name: 'Pull changes' }),
    );

    expect(
      await within(feedSection).findByText(
        'Pulled 1 change. Cursor is now 5.',
      ),
    ).toBeInTheDocument();
    expect(
      within(feedSection).getByRole('cell', { name: '5' }),
    ).toBeInTheDocument();
    expect(
      within(feedSection).getByText('{"name":"Widget","sku":"SKU-001"}'),
    ).toBeInTheDocument();

    await waitFor(async () => {
      expect((await ensureSyncMeta(organizationId)).lastPulledSequence).toBe(
        '5',
      );
    });
    await user.click(
      within(feedSection).getByRole('button', { name: 'Pull changes' }),
    );
    await waitFor(() => {
      expect(pullAfterValues).toEqual(['0', '5']);
    });
    expect(
      await within(feedSection).findByText(
        'Pulled 0 changes. Cursor is now 5.',
      ),
    ).toBeInTheDocument();
  });

  it('hides write controls from read-only synchronization users', async () => {
    const meta = await ensureSyncMeta(organizationId);
    await updateSyncMeta(organizationId, { deviceRegistered: true });
    await saveCachedOrganizationData(organizationId, cachedData);
    await putLocalOperation(
      buildOperation({
        status: 'CONFLICT',
        deviceId: meta.deviceId,
      }),
    );
    await putLocalOperation(
      buildOperation({
        operationId: '0190f1b2-0000-7000-8000-000000000011',
        status: 'PENDING',
        deviceId: meta.deviceId,
      }),
    );

    server.use(
      http.get(`${API_BASE}/sync/status`, () =>
        HttpResponse.json(statusResponse({ deviceId: meta.deviceId })),
      ),
    );

    renderSyncManager(['sync.read']);

    expect(
      await screen.findByText(
        'You do not have permission to queue offline stock movements or synchronize operations.',
      ),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: 'Queue offline movement' }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: 'Synchronize now' }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: /Retry conflicted operation/ }),
    ).not.toBeInTheDocument();

    const queueSection = sectionFor('Offline operation queue');
    expect(
      await within(queueSection).findByRole('cell', { name: 'Conflict' }),
    ).toBeInTheDocument();
    expect(
      within(queueSection).getByText(
        /resolving conflicts requires synchronization write permission/,
      ),
    ).toBeInTheDocument();
  });

  it('synchronizes queued operations automatically when connectivity returns', async () => {
    await ensureSyncMeta(organizationId);
    await saveCachedOrganizationData(organizationId, cachedData);
    const operation = buildOperation();
    await putLocalOperation(operation);

    Object.defineProperty(navigator, 'onLine', {
      configurable: true,
      value: false,
    });

    let recordCalls = 0;
    let synchronizeCalls = 0;

    server.use(
      http.post(`${API_BASE}/sync/operations`, () => {
        recordCalls += 1;
        return HttpResponse.json([buildServerOperation(operation)], {
          status: 201,
        });
      }),
      http.post(`${API_BASE}/sync/synchronize`, () => {
        synchronizeCalls += 1;
        return HttpResponse.json({
          deviceId: operation.deviceId,
          results: [{ operationId: operation.operationId, status: 'ACCEPTED' }],
        });
      }),
      http.get(`${API_BASE}/sync/status`, () =>
        HttpResponse.json(statusResponse()),
      ),
    );

    renderSyncManager(['sync.read', 'sync.write']);

    const statusSection = sectionFor('Synchronization status');
    expect(
      await within(statusSection).findByText(
        /Offline — operations are stored locally/,
      ),
    ).toBeInTheDocument();
    expect(recordCalls).toBe(0);

    Object.defineProperty(navigator, 'onLine', {
      configurable: true,
      value: true,
    });
    window.dispatchEvent(new Event('online'));

    expect(
      await within(statusSection).findByText(
        /Online — synchronization is available\./,
      ),
    ).toBeInTheDocument();
    await waitFor(() => {
      expect(recordCalls).toBe(1);
      expect(synchronizeCalls).toBe(1);
    });
    expect(
      await within(statusSection).findByText(
        'Synchronization complete: 1 accepted.',
      ),
    ).toBeInTheDocument();
    const queueSection = sectionFor('Offline operation queue');
    expect(
      await within(queueSection).findByRole('cell', { name: 'Synced' }),
    ).toBeInTheDocument();
  });
});
