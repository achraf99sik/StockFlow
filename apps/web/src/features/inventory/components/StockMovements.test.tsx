import { API_PREFIX } from '@stockflow/contracts';
import { configureStore } from '@reduxjs/toolkit';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { HttpResponse, http } from 'msw';
import { useState } from 'react';
import { Provider } from 'react-redux';
import { describe, expect, it, vi } from 'vitest';
import { sessionSlice } from '@auth/index.js';
import { configureApiClient } from '@shared/api/index.js';
import { server } from '@test/setup.js';
import type { InventoryMovement } from '../api/inventory.queries.js';
import type { StockMovementsSearch } from '../model/stock-search.js';
import { StockMovements } from './StockMovements.js';

const API_BASE = `http://localhost:3000${API_PREFIX}`;
const organizationId = '0190f1b2-0000-7000-8000-000000000001';
const memberId = '0190f1b2-0000-7000-8000-000000000002';
const productId = '0190f1b2-0000-7000-8000-000000000020';
const warehouseId = '0190f1b2-0000-7000-8000-000000000030';
const movementId = '0190f1b2-0000-7000-8000-000000000050';
const reversalId = '0190f1b2-0000-7000-8000-000000000051';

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

function buildMovement(
  overrides: Partial<InventoryMovement> = {},
): InventoryMovement {
  return {
    id: movementId,
    createdByMemberId: memberId,
    reversalOfId: null,
    reversedById: null,
    type: 'RECEIPT',
    reasonCode: null,
    reversalReason: null,
    reference: 'PO-1',
    notes: 'Initial delivery',
    idempotencyKey: 'receipt-key',
    occurredAt: '2026-01-02T10:00:00.000Z',
    createdAt: '2026-01-02T10:00:00.000Z',
    entries: [
      {
        id: '0190f1b2-0000-7000-8000-000000000060',
        productId,
        warehouseId,
        delta: '5',
        balanceAfter: '5',
        createdAt: '2026-01-02T10:00:00.000Z',
      },
    ],
    ...overrides,
  };
}

function renderStockMovements(permissions: string[]) {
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

  let latestSearch: StockMovementsSearch = {};
  function Harness() {
    const [search, setSearch] = useState<StockMovementsSearch>({});
    latestSearch = search;
    return (
      <StockMovements
        search={search}
        onSearchChange={(next) => setSearch(next)}
      />
    );
  }

  render(
    <Provider store={store}>
      <QueryClientProvider client={queryClient}>
        <Harness />
      </QueryClientProvider>
    </Provider>,
  );

  return {
    getLatestSearch: () => latestSearch,
  };
}

describe('StockMovements', () => {
  it('shows movement history without reversal controls for readers', async () => {
    server.use(
      http.get(`${API_BASE}/catalog/products`, () =>
        HttpResponse.json({ items: [product], total: 1, page: 1, limit: 100 }),
      ),
      http.get(`${API_BASE}/catalog/warehouses`, () =>
        HttpResponse.json([warehouse]),
      ),
      http.get(`${API_BASE}/inventory/movements`, () =>
        HttpResponse.json({
          items: [buildMovement()],
          total: 1,
          page: 1,
          limit: 20,
        }),
      ),
    );

    renderStockMovements(['inventory.read']);

    const table = await screen.findByRole('table');
    expect(within(table).getByText('Widget (SKU-001)')).toBeInTheDocument();
    expect(within(table).getByText('Receipt')).toBeInTheDocument();
    expect(within(table).getByText('Posted')).toBeInTheDocument();
    expect(within(table).getByText(/Main Warehouse/)).toBeInTheDocument();
    expect(within(table).getByText(/\+5/)).toBeInTheDocument();
    expect(within(table).getByText('PO-1')).toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: `Reverse movement ${movementId}` }),
    ).not.toBeInTheDocument();
  });

  it('reverses a movement for users with reversal permission', async () => {
    const user = userEvent.setup();
    let reversalBody: Record<string, unknown> = {};
    let reversalPath: string | null = null;

    server.use(
      http.get(`${API_BASE}/catalog/products`, () =>
        HttpResponse.json({ items: [product], total: 1, page: 1, limit: 100 }),
      ),
      http.get(`${API_BASE}/catalog/warehouses`, () =>
        HttpResponse.json([warehouse]),
      ),
      http.get(`${API_BASE}/inventory/movements`, () =>
        HttpResponse.json({
          items: [buildMovement()],
          total: 1,
          page: 1,
          limit: 20,
        }),
      ),
      http.post(
        `${API_BASE}/inventory/movements/:movementId/reverse`,
        async ({ request }) => {
          reversalPath = new URL(request.url).pathname;
          reversalBody = (await request.json()) as Record<string, unknown>;
          return HttpResponse.json(
            buildMovement({
              id: reversalId,
              reversalOfId: movementId,
              reversalReason: 'Entered twice',
              idempotencyKey: reversalBody.idempotencyKey as string,
              entries: [
                {
                  id: '0190f1b2-0000-7000-8000-000000000061',
                  productId,
                  warehouseId,
                  delta: '-5',
                  balanceAfter: '0',
                  createdAt: '2026-01-03T10:00:00.000Z',
                },
              ],
            }),
            { status: 201 },
          );
        },
      ),
    );

    renderStockMovements(['inventory.read', 'inventory.reverse']);

    await user.click(
      await screen.findByRole('button', {
        name: `Reverse movement ${movementId}`,
      }),
    );
    expect(
      await screen.findByRole('heading', { name: 'Reverse movement' }),
    ).toBeInTheDocument();
    await user.type(screen.getByLabelText('Reversal reason'), 'Entered twice');
    await user.click(
      screen.getByRole('button', { name: 'Confirm reversal' }),
    );

    await waitFor(() => {
      expect(Object.keys(reversalBody).length).toBeGreaterThan(0);
    });
    expect(reversalPath).toBe(
      `${API_PREFIX}/inventory/movements/${movementId}/reverse`,
    );
    expect(reversalBody).toMatchObject({ reason: 'Entered twice' });
    expect(typeof reversalBody.idempotencyKey).toBe('string');
    expect(
      await screen.findByText('Stock movement reversed.'),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole('heading', { name: 'Reverse movement' }),
    ).not.toBeInTheDocument();
  });

  it('applies movement type and product filters', async () => {
    const user = userEvent.setup();
    const seenUrls: URL[] = [];

    server.use(
      http.get(`${API_BASE}/catalog/products`, () =>
        HttpResponse.json({ items: [product], total: 1, page: 1, limit: 100 }),
      ),
      http.get(`${API_BASE}/catalog/warehouses`, () =>
        HttpResponse.json([warehouse]),
      ),
      http.get(`${API_BASE}/inventory/movements`, ({ request }) => {
        const url = new URL(request.url);
        seenUrls.push(url);
        return HttpResponse.json({
          items: [buildMovement()],
          total: 1,
          page: 1,
          limit: 20,
        });
      }),
    );

    renderStockMovements(['inventory.read']);

    await screen.findByRole('table');
    await user.selectOptions(screen.getByLabelText('Movement type'), 'ISSUE');
    await user.selectOptions(screen.getByLabelText('Product'), productId);
    await user.click(screen.getByRole('button', { name: 'Apply filters' }));

    await waitFor(() => {
      expect(
        seenUrls.some(
          (url) =>
            url.searchParams.get('type') === 'ISSUE' &&
            url.searchParams.get('productId') === productId,
        ),
      ).toBe(true);
    });
  });

  it('exports filtered movement history as a CSV download', async () => {
    const user = userEvent.setup();
    const movementUrls: URL[] = [];
    const exportUrls: URL[] = [];
    let downloadName: string | undefined;

    const createObjectUrl = vi.fn(() => 'blob:stock-movements');
    const revokeObjectUrl = vi.fn();
    Object.defineProperty(URL, 'createObjectURL', {
      configurable: true,
      value: createObjectUrl,
    });
    Object.defineProperty(URL, 'revokeObjectURL', {
      configurable: true,
      value: revokeObjectUrl,
    });
    const clickSpy = vi
      .spyOn(HTMLAnchorElement.prototype, 'click')
      .mockImplementation(function (this: HTMLAnchorElement) {
        downloadName = this.download;
      });

    server.use(
      http.get(`${API_BASE}/catalog/products`, () =>
        HttpResponse.json({ items: [product], total: 1, page: 1, limit: 100 }),
      ),
      http.get(`${API_BASE}/catalog/warehouses`, () =>
        HttpResponse.json([warehouse]),
      ),
      http.get(`${API_BASE}/inventory/movements`, ({ request }) => {
        movementUrls.push(new URL(request.url));
        return HttpResponse.json({
          items: [buildMovement()],
          total: 1,
          page: 1,
          limit: 20,
        });
      }),
      http.get(`${API_BASE}/inventory/movements/export`, ({ request }) => {
        exportUrls.push(new URL(request.url));
        return HttpResponse.text('id,type\nmovement-1,RECEIPT\n', {
          headers: { 'Content-Type': 'text/csv' },
        });
      }),
    );

    renderStockMovements(['inventory.read']);

    await screen.findByRole('table');
    await user.selectOptions(screen.getByLabelText('Movement type'), 'ISSUE');
    await user.click(screen.getByRole('button', { name: 'Apply filters' }));
    await waitFor(() => {
      expect(
        movementUrls.some(
          (url) => url.searchParams.get('type') === 'ISSUE',
        ),
      ).toBe(true);
    });
    await user.click(screen.getByRole('button', { name: 'Export CSV' }));

    await waitFor(() => {
      expect(exportUrls.length).toBeGreaterThan(0);
    });
    expect(exportUrls[0]?.pathname).toBe(
      `${API_PREFIX}/inventory/movements/export`,
    );
    expect(exportUrls[0]?.searchParams.get('type')).toBe('ISSUE');
    expect(downloadName).toBe('stock-movements.csv');
    expect(createObjectUrl).toHaveBeenCalled();
    expect(revokeObjectUrl).toHaveBeenCalled();

    clickSpy.mockRestore();
  });
});
