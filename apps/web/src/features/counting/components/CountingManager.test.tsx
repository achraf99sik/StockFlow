import { API_PREFIX } from '@stockflow/contracts';
import { configureStore } from '@reduxjs/toolkit';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { HttpResponse, http } from 'msw';
import { useState } from 'react';
import { Provider } from 'react-redux';
import { describe, expect, it } from 'vitest';
import { sessionSlice } from '@auth/index.js';
import { configureApiClient } from '@shared/api/index.js';
import { server } from '@test/setup.js';
import type {
  CountingAttempt,
  CountingSession,
} from '../api/counting.queries.js';
import type { CountsSearch } from '../model/counting-search.js';
import { CountingManager } from './CountingManager.js';

const API_BASE = `http://localhost:3000${API_PREFIX}`;
const organizationId = '0190f1b2-0000-7000-8000-000000000001';
const memberId = '0190f1b2-0000-7000-8000-000000000002';
const productId = '0190f1b2-0000-7000-8000-000000000020';
const warehouseId = '0190f1b2-0000-7000-8000-000000000030';
const sessionId = '0190f1b2-0000-7000-8000-000000000040';
const itemId = '0190f1b2-0000-7000-8000-000000000041';
const productLabel = 'Widget (SKU-001)';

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

function buildSession(
  overrides: Partial<CountingSession> = {},
): CountingSession {
  return {
    id: sessionId,
    warehouseId,
    createdByMemberId: memberId,
    completedByMemberId: null,
    approvedByMemberId: null,
    name: 'Cycle count',
    status: 'IN_PROGRESS',
    startedAt: '2026-02-01T09:00:00.000Z',
    completedAt: null,
    approvedAt: null,
    cancelReason: null,
    createdAt: '2026-02-01T09:00:00.000Z',
    updatedAt: '2026-02-01T09:00:00.000Z',
    items: [
      {
        id: itemId,
        productId,
        snapshotQuantity: '10',
        createdAt: '2026-02-01T09:00:00.000Z',
        attempts: [],
      },
    ],
    ...overrides,
  };
}

let attemptCounter = 0;
function buildAttempt(
  overrides: Partial<CountingAttempt> = {},
): CountingAttempt {
  attemptCounter += 1;
  return {
    id: `0190f1b2-0000-7000-8000-${String(60 + attemptCounter).padStart(12, '0')}`,
    inventoryItemId: itemId,
    countedByMemberId: memberId,
    attemptNumber: 1,
    countedQuantity: '12.5',
    notes: null,
    isAccepted: true,
    countedAt: '2026-02-01T10:00:00.000Z',
    ...overrides,
  };
}

function mockReferenceData() {
  server.use(
    http.get(`${API_BASE}/catalog/products`, () =>
      HttpResponse.json({ items: [product], total: 1, page: 1, limit: 100 }),
    ),
    http.get(`${API_BASE}/catalog/warehouses`, () =>
      HttpResponse.json([warehouse]),
    ),
  );
}

function mockEmptyPreviousCounts() {
  server.use(
    http.get(`${API_BASE}/inventory-counts`, () =>
      HttpResponse.json({ items: [], total: 0, page: 1, limit: 20 }),
    ),
  );
}

function renderCountingManager(permissions: string[]) {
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

  function Harness() {
    const [search, setSearch] = useState<CountsSearch>({});
    return (
      <CountingManager search={search} onSearchChange={setSearch} />
    );
  }

  render(
    <Provider store={store}>
      <QueryClientProvider client={queryClient}>
        <Harness />
      </QueryClientProvider>
    </Provider>,
  );
}

async function startCount(user: ReturnType<typeof userEvent.setup>) {
  const startSection = screen
    .getByRole('heading', { name: 'Start inventory count' })
    .closest('section')!;
  await within(startSection).findByRole('option', {
    name: 'Main Warehouse (MAIN)',
  });
  await user.selectOptions(
    within(startSection).getByLabelText('Warehouse'),
    warehouseId,
  );
  await user.type(within(startSection).getByLabelText('Count name'), 'Cycle count');
  await user.click(within(startSection).getByRole('button', { name: 'Start count' }));
  return screen.findByRole('heading', { name: 'Cycle count' });
}

describe('CountingManager', () => {
  it('starts a count, records and recounts physical quantities, and reviews differences', async () => {
    const user = userEvent.setup();
    let startBody: Record<string, unknown> = {};
    let recordedBody: Record<string, unknown> = {};
    let recordedPath: string | null = null;
    let recordedAttempt: CountingAttempt | null = null;
    let attemptNumber = 0;

    mockReferenceData();
    mockEmptyPreviousCounts();
    server.use(
      http.post(`${API_BASE}/inventory-counts`, async ({ request }) => {
        startBody = (await request.json()) as Record<string, unknown>;
        return HttpResponse.json(buildSession(), { status: 201 });
      }),
      http.post(
        `${API_BASE}/inventory-counts/:sessionId/items`,
        async ({ request }) => {
          attemptNumber += 1;
          recordedPath = new URL(request.url).pathname;
          recordedBody = (await request.json()) as Record<string, unknown>;
          recordedAttempt = buildAttempt({
            attemptNumber,
            countedQuantity: String(recordedBody.countedQuantity),
            notes:
              typeof recordedBody.notes === 'string'
                ? recordedBody.notes
                : null,
          });
          return HttpResponse.json(recordedAttempt, { status: 201 });
        },
      ),
      http.get(
        `${API_BASE}/inventory-counts/:sessionId/differences`,
        () => {
          if (!recordedAttempt) return HttpResponse.json([]);
          return HttpResponse.json([
            {
              itemId,
              productId,
              snapshotQuantity: '10',
              countedQuantity: recordedAttempt.countedQuantity,
              difference: String(
                Number(recordedAttempt.countedQuantity) - 10,
              ),
            },
          ]);
        },
      ),
    );

    renderCountingManager(['counting.read', 'counting.write']);

    const overviewHeading = await startCount(user);

    expect(startBody).toEqual({ warehouseId, name: 'Cycle count' });
    expect(
      await screen.findByText('Inventory count "Cycle count" started.'),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: 'Approve count adjustments' }),
    ).not.toBeInTheDocument();

    const overviewSection = overviewHeading.closest('section')!;
    expect(
      within(overviewSection).getByText('0 of 1 items counted'),
    ).toBeInTheDocument();
    const itemsSection = screen
      .getByRole('heading', { name: 'Count items' })
      .closest('section')!;
    expect(
      await within(itemsSection).findByText(productLabel),
    ).toBeInTheDocument();
    expect(within(itemsSection).getByText('10 Piece')).toBeInTheDocument();

    await user.click(
      within(itemsSection).getByRole('button', {
        name: `Record count for ${productLabel}`,
      }),
    );
    const recordSection = screen
      .getByRole('heading', { name: `Record count: ${productLabel}` })
      .closest('section')!;
    expect(
      within(recordSection).getByLabelText('Counted quantity'),
    ).toHaveValue(null);
    await user.type(
      within(recordSection).getByLabelText('Counted quantity'),
      '12.5',
    );
    await user.type(
      within(recordSection).getByLabelText('Count notes'),
      'Found extra',
    );
    await user.click(
      within(recordSection).getByRole('button', { name: 'Save count' }),
    );

    await waitFor(() => {
      expect(Object.keys(recordedBody).length).toBeGreaterThan(0);
    });
    expect(recordedPath).toBe(
      `${API_PREFIX}/inventory-counts/${sessionId}/items`,
    );
    expect(recordedBody).toEqual({
      itemId,
      countedQuantity: 12.5,
      notes: 'Found extra',
    });
    expect(
      await screen.findByText(`Physical count recorded for ${productLabel}.`),
    ).toBeInTheDocument();
    expect(
      within(itemsSection).getByText('12.5 Piece'),
    ).toBeInTheDocument();
    expect(within(itemsSection).getByText('+2.5')).toBeInTheDocument();
    expect(
      within(overviewSection).getByText('1 of 1 items counted'),
    ).toBeInTheDocument();

    const differencesSection = screen
      .getByRole('heading', { name: 'Count differences' })
      .closest('section')!;
    expect(
      await within(differencesSection).findByText(
        /1 counted item, 1 with a variance/,
      ),
    ).toBeInTheDocument();
    expect(
      within(differencesSection).getByText(productLabel),
    ).toBeInTheDocument();
    expect(within(differencesSection).getByText('+2.5')).toBeInTheDocument();

    await user.click(
      within(itemsSection).getByRole('button', {
        name: `Record count for ${productLabel}`,
      }),
    );
    const recountSection = screen
      .getByRole('heading', { name: `Record count: ${productLabel}` })
      .closest('section')!;
    expect(
      within(recountSection).getByLabelText('Counted quantity'),
    ).toHaveValue(12.5);
    await user.clear(within(recountSection).getByLabelText('Counted quantity'));
    await user.type(
      within(recountSection).getByLabelText('Counted quantity'),
      '11',
    );
    await user.click(
      within(recountSection).getByRole('button', { name: 'Save count' }),
    );

    await waitFor(() => {
      expect(attemptNumber).toBe(2);
    });
    expect(recordedBody).toMatchObject({
      itemId,
      countedQuantity: 11,
      notes: 'Found extra',
    });
    await waitFor(() => {
      expect(within(itemsSection).getByText('11 Piece')).toBeInTheDocument();
    });
    expect(within(itemsSection).getByText('+1')).toBeInTheDocument();
  });

  it('approves a count for approvers and refreshes history', async () => {
    const user = userEvent.setup();
    let approved = false;
    let approvalPath: string | null = null;

    const completedSession = buildSession({
      status: 'COMPLETED',
      completedByMemberId: memberId,
      approvedByMemberId: memberId,
      completedAt: '2026-02-01T11:00:00.000Z',
      approvedAt: '2026-02-01T11:00:00.000Z',
      items: [
        {
          id: itemId,
          productId,
          snapshotQuantity: '10',
          createdAt: '2026-02-01T09:00:00.000Z',
          attempts: [
            buildAttempt({
              countedQuantity: '12.5',
              countedAt: '2026-02-01T10:00:00.000Z',
            }),
          ],
        },
      ],
    });

    mockReferenceData();
    server.use(
      http.get(`${API_BASE}/inventory-counts`, () =>
        HttpResponse.json(
          approved
            ? { items: [completedSession], total: 1, page: 1, limit: 20 }
            : { items: [], total: 0, page: 1, limit: 20 },
        ),
      ),
      http.post(`${API_BASE}/inventory-counts`, () =>
        HttpResponse.json(buildSession(), { status: 201 }),
      ),
      http.get(
        `${API_BASE}/inventory-counts/:sessionId/differences`,
        () => HttpResponse.json([]),
      ),
      http.post(
        `${API_BASE}/inventory-counts/:sessionId/approve`,
        ({ request }) => {
          approvalPath = new URL(request.url).pathname;
          approved = true;
          return HttpResponse.json(completedSession);
        },
      ),
    );

    renderCountingManager([
      'counting.read',
      'counting.write',
      'counting.approve',
    ]);

    await startCount(user);
    await user.click(
      screen.getByRole('button', { name: 'Approve count adjustments' }),
    );

    expect(
      screen.getByRole('heading', { name: 'Approve inventory count' }),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/0 items with a variance/),
    ).toBeInTheDocument();
    await user.click(
      screen.getByRole('button', { name: 'Confirm approval' }),
    );

    await waitFor(() => {
      expect(approvalPath).toBe(
        `${API_PREFIX}/inventory-counts/${sessionId}/approve`,
      );
    });
    expect(
      await screen.findByText(
        'Inventory count approved and adjustments posted.',
      ),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { name: 'Start inventory count' }),
    ).toBeInTheDocument();

    const historySection = screen
      .getByRole('heading', { name: 'Previous counts' })
      .closest('section')!;
    expect(
      await within(historySection).findByRole('cell', { name: 'Completed' }),
    ).toBeInTheDocument();
    expect(
      within(historySection).getByRole('cell', { name: 'Cycle count' }),
    ).toBeInTheDocument();
  });

  it('cancels an active count with an optional reason', async () => {
    const user = userEvent.setup();
    let cancelledSession: CountingSession | null = null;
    let deleteBody: Record<string, unknown> = {};
    let deletePath: string | null = null;

    mockReferenceData();
    server.use(
      http.get(`${API_BASE}/inventory-counts`, () =>
        HttpResponse.json(
          cancelledSession
            ? { items: [cancelledSession], total: 1, page: 1, limit: 20 }
            : { items: [], total: 0, page: 1, limit: 20 },
        ),
      ),
      http.post(`${API_BASE}/inventory-counts`, () =>
        HttpResponse.json(buildSession(), { status: 201 }),
      ),
      http.get(
        `${API_BASE}/inventory-counts/:sessionId/differences`,
        () => HttpResponse.json([]),
      ),
      http.delete(
        `${API_BASE}/inventory-counts/:sessionId`,
        async ({ request }) => {
          deletePath = new URL(request.url).pathname;
          deleteBody = (await request.json()) as Record<string, unknown>;
          cancelledSession = buildSession({
            status: 'CANCELLED',
            completedByMemberId: memberId,
            completedAt: '2026-02-01T12:00:00.000Z',
            cancelReason:
              typeof deleteBody.reason === 'string'
                ? deleteBody.reason
                : null,
          });
          return new HttpResponse(null, { status: 204 });
        },
      ),
    );

    renderCountingManager(['counting.read', 'counting.write']);

    await startCount(user);
    await user.click(screen.getByRole('button', { name: 'Cancel count' }));

    expect(
      screen.getByRole('heading', { name: 'Cancel inventory count' }),
    ).toBeInTheDocument();
    await user.type(
      screen.getByLabelText('Cancellation reason'),
      'Wrong warehouse',
    );
    await user.click(
      screen.getByRole('button', { name: 'Confirm cancellation' }),
    );

    await waitFor(() => {
      expect(deletePath).toBe(
        `${API_PREFIX}/inventory-counts/${sessionId}`,
      );
    });
    expect(deleteBody).toEqual({ reason: 'Wrong warehouse' });
    expect(
      await screen.findByText('Inventory count cancelled.'),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { name: 'Start inventory count' }),
    ).toBeInTheDocument();

    const historySection = screen
      .getByRole('heading', { name: 'Previous counts' })
      .closest('section')!;
    expect(
      await within(historySection).findByText('Cancelled'),
    ).toBeInTheDocument();
    await user.click(
      within(historySection).getByRole('button', {
        name: 'View details for Cycle count',
      }),
    );
    expect(
      within(historySection).getByText('Cancellation reason'),
    ).toBeInTheDocument();
    expect(
      within(historySection).getByText('Wrong warehouse'),
    ).toBeInTheDocument();
  });

  it('shows read-only guidance without counting write permission', async () => {
    mockReferenceData();
    mockEmptyPreviousCounts();

    renderCountingManager(['counting.read']);

    expect(
      await screen.findByText(
        'You do not have permission to start or record inventory counts.',
      ),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: 'Start count' }),
    ).not.toBeInTheDocument();
    expect(
      await screen.findByText('No completed or cancelled counts found.'),
    ).toBeInTheDocument();
  });
});
