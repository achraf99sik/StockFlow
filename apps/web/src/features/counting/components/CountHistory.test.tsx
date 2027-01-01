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
import type { CountingSession } from '../api/counting.queries.js';
import type { CountsSearch } from '../model/counting-search.js';
import { CountHistory } from './CountHistory.js';

const API_BASE = `http://localhost:3000${API_PREFIX}`;
const organizationId = '0190f1b2-0000-7000-8000-000000000001';
const memberId = '0190f1b2-0000-7000-8000-000000000002';
const productId = '0190f1b2-0000-7000-8000-000000000020';
const secondProductId = '0190f1b2-0000-7000-8000-000000000021';
const warehouseId = '0190f1b2-0000-7000-8000-000000000030';
const sessionId = '0190f1b2-0000-7000-8000-000000000040';
const itemId = '0190f1b2-0000-7000-8000-000000000041';
const secondItemId = '0190f1b2-0000-7000-8000-000000000042';

function buildProduct(
  id: string,
  sku: string,
  name: string,
  unit: 'PIECE' | 'KILOGRAM' = 'PIECE',
) {
  return {
    id,
    categoryId: null,
    sku,
    name,
    description: null,
    unit,
    reorderLevel: null,
    unitCost: null,
    isActive: true,
    version: 0,
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
    deletedAt: null,
    barcodes: [],
  };
}

const product = buildProduct(productId, 'SKU-001', 'Widget');
const secondProduct = buildProduct(secondProductId, 'SKU-002', 'Gadget', 'KILOGRAM');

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

const completedSession: CountingSession = {
  id: sessionId,
  warehouseId,
  createdByMemberId: memberId,
  completedByMemberId: memberId,
  approvedByMemberId: memberId,
  name: 'Monthly count',
  status: 'COMPLETED',
  startedAt: '2026-02-01T09:00:00.000Z',
  completedAt: '2026-02-01T11:00:00.000Z',
  approvedAt: '2026-02-01T11:00:00.000Z',
  cancelReason: null,
  createdAt: '2026-02-01T09:00:00.000Z',
  updatedAt: '2026-02-01T11:00:00.000Z',
  items: [
    {
      id: itemId,
      productId,
      snapshotQuantity: '10',
      createdAt: '2026-02-01T09:00:00.000Z',
      attempts: [
        {
          id: '0190f1b2-0000-7000-8000-000000000050',
          inventoryItemId: itemId,
          countedByMemberId: memberId,
          attemptNumber: 1,
          countedQuantity: '9',
          notes: null,
          isAccepted: false,
          countedAt: '2026-02-01T10:00:00.000Z',
        },
        {
          id: '0190f1b2-0000-7000-8000-000000000051',
          inventoryItemId: itemId,
          countedByMemberId: memberId,
          attemptNumber: 2,
          countedQuantity: '12.5',
          notes: 'Recount',
          isAccepted: true,
          countedAt: '2026-02-01T10:30:00.000Z',
        },
      ],
    },
    {
      id: secondItemId,
      productId: secondProductId,
      snapshotQuantity: '3',
      createdAt: '2026-02-01T09:00:00.000Z',
      attempts: [],
    },
  ],
};

function renderCountHistory() {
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
            permissions: ['counting.read'],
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
    return <CountHistory search={search} onSearchChange={setSearch} />;
  }

  render(
    <Provider store={store}>
      <QueryClientProvider client={queryClient}>
        <Harness />
      </QueryClientProvider>
    </Provider>,
  );
}

describe('CountHistory', () => {
  it('lists previous counts, shows attempt details, filters, and paginates', async () => {
    const user = userEvent.setup();
    const seenUrls: URL[] = [];

    server.use(
      http.get(`${API_BASE}/catalog/products`, () =>
        HttpResponse.json({
          items: [product, secondProduct],
          total: 2,
          page: 1,
          limit: 100,
        }),
      ),
      http.get(`${API_BASE}/catalog/warehouses`, () =>
        HttpResponse.json([warehouse]),
      ),
      http.get(`${API_BASE}/inventory-counts`, ({ request }) => {
        const url = new URL(request.url);
        seenUrls.push(url);
        return HttpResponse.json({
          items: [completedSession],
          total: 25,
          page: Number(url.searchParams.get('page') ?? 1),
          limit: 20,
        });
      }),
    );

    renderCountHistory();

    const historySection = screen
      .getByRole('heading', { name: 'Previous counts' })
      .closest('section')!;
    const table = await within(historySection).findByRole('table');
    const row = within(table).getByText('Monthly count').closest('tr')!;
    expect(within(row).getByText('Main Warehouse (MAIN)')).toBeInTheDocument();
    expect(within(row).getByText('Completed')).toBeInTheDocument();
    expect(within(row).getByText('1 of 2 items')).toBeInTheDocument();
    expect(within(row).getByText('1')).toBeInTheDocument();
    expect(within(historySection).getByText('Page 1 of 2')).toBeInTheDocument();

    await user.click(
      within(historySection).getByRole('button', {
        name: 'View details for Monthly count',
      }),
    );
    const detailsSection = within(historySection)
      .getByRole('heading', { name: 'Count details: Monthly count' })
      .closest('section')!;
    expect(within(detailsSection).getByText('Widget (SKU-001)')).toBeInTheDocument();
    expect(
      within(detailsSection).getByText('Gadget (SKU-002)'),
    ).toBeInTheDocument();
    expect(
      within(detailsSection).getByText(/Attempt #1: 9 Piece — Superseded/),
    ).toBeInTheDocument();
    expect(
      within(detailsSection).getByText(
        /Attempt #2: 12.5 Piece — Accepted — Recount/,
      ),
    ).toBeInTheDocument();
    expect(within(detailsSection).getByText('Not counted')).toBeInTheDocument();
    expect(within(detailsSection).getByText('+2.5')).toBeInTheDocument();

    await user.click(
      within(detailsSection).getByRole('button', { name: 'Close details' }),
    );
    expect(
      within(historySection).queryByRole('heading', {
        name: 'Count details: Monthly count',
      }),
    ).not.toBeInTheDocument();

    await user.selectOptions(
      within(historySection).getByLabelText('Warehouse'),
      warehouseId,
    );
    await user.click(
      within(historySection).getByRole('button', { name: 'Apply filters' }),
    );
    await waitFor(() => {
      expect(
        seenUrls.some(
          (url) => url.searchParams.get('warehouseId') === warehouseId,
        ),
      ).toBe(true);
    });

    await user.click(
      within(historySection).getByRole('button', { name: 'Next page' }),
    );
    await waitFor(() => {
      expect(
        seenUrls.some(
          (url) =>
            url.searchParams.get('warehouseId') === warehouseId &&
            url.searchParams.get('page') === '2',
        ),
      ).toBe(true);
    });
    expect(
      await within(historySection).findByText('Page 2 of 2'),
    ).toBeInTheDocument();
  });
});
