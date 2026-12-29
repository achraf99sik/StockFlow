import { API_PREFIX } from '@stockflow/contracts';
import { configureStore } from '@reduxjs/toolkit';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import {
  Outlet,
  RouterProvider,
  createMemoryHistory,
  createRootRoute,
  createRoute,
  createRouter,
} from '@tanstack/react-router';
import { render, screen, within } from '@testing-library/react';
import { HttpResponse, http } from 'msw';
import { useState } from 'react';
import { Provider } from 'react-redux';
import { describe, expect, it } from 'vitest';
import { sessionSlice } from '@auth/index.js';
import { configureApiClient } from '@shared/api/index.js';
import { server } from '@test/setup.js';
import type { StockBalancesSearch } from '../model/stock-search.js';
import { StockBalances } from './StockBalances.js';

const API_BASE = `http://localhost:3000${API_PREFIX}`;
const organizationId = '0190f1b2-0000-7000-8000-000000000001';
const memberId = '0190f1b2-0000-7000-8000-000000000002';
const productId = '0190f1b2-0000-7000-8000-000000000020';
const warehouseId = '0190f1b2-0000-7000-8000-000000000030';

const balance = {
  id: '0190f1b2-0000-7000-8000-000000000040',
  productId,
  warehouseId,
  productSku: 'SKU-001',
  productName: 'Widget',
  productUnit: 'PIECE',
  warehouseCode: 'MAIN',
  warehouseName: 'Main Warehouse',
  quantity: '2',
  reorderLevel: '5',
  version: 2,
  updatedAt: '2026-01-02T10:00:00.000Z',
};

function renderStockBalances(permissions: string[]) {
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
    const [search, setSearch] = useState<StockBalancesSearch>({});
    return <StockBalances search={search} onSearchChange={setSearch} />;
  }

  const rootRoute = createRootRoute({ component: Outlet });
  const balancesRoute = createRoute({
    getParentRoute: () => rootRoute,
    path: '/',
    component: Harness,
  });
  const productDetailRoute = createRoute({
    getParentRoute: () => rootRoute,
    path: '/catalog/products/$productId',
    component: () => <p>Product detail</p>,
  });
  const router = createRouter({
    routeTree: rootRoute.addChildren([balancesRoute, productDetailRoute]),
    history: createMemoryHistory({ initialEntries: ['/'] }),
  });

  render(
    <Provider store={store}>
      <QueryClientProvider client={queryClient}>
        <RouterProvider router={router} />
      </QueryClientProvider>
    </Provider>,
  );
}

describe('StockBalances', () => {
  it('shows balances and low stock alerts with catalog links for catalog readers', async () => {
    server.use(
      http.get(`${API_BASE}/catalog/products`, () =>
        HttpResponse.json({
          items: [],
          total: 0,
          page: 1,
          limit: 100,
        }),
      ),
      http.get(`${API_BASE}/catalog/warehouses`, () =>
        HttpResponse.json([]),
      ),
      http.get(`${API_BASE}/inventory/balances`, () =>
        HttpResponse.json({
          items: [balance],
          total: 1,
          page: 1,
          limit: 20,
        }),
      ),
      http.get(`${API_BASE}/inventory/balances/low-stock`, () =>
        HttpResponse.json([balance]),
      ),
    );

    renderStockBalances(['inventory.read', 'catalog.read']);

    const productLink = await screen.findByRole('link', { name: 'Widget' });
    expect(productLink).toHaveAttribute(
      'href',
      `/catalog/products/${productId}`,
    );
    const row = productLink.closest('tr');
    expect(row).not.toBeNull();
    expect(row).toHaveTextContent('SKU-001');
    expect(row).toHaveTextContent('Main Warehouse');
    expect(row).toHaveTextContent('MAIN');
    expect(row).toHaveTextContent('2');
    expect(row).toHaveTextContent('Piece');

    const alertsSection = screen
      .getByRole('heading', { name: 'Low stock alerts' })
      .closest('section')!;
    expect(
      within(alertsSection).queryByText('No low stock alerts.'),
    ).not.toBeInTheDocument();
    expect(await within(alertsSection).findByText('Widget')).toBeInTheDocument();
    expect(within(alertsSection).getByText(/reorder level 5/)).toBeInTheDocument();
  });

  it('does not link products without catalog permission', async () => {
    server.use(
      http.get(`${API_BASE}/catalog/products`, () =>
        HttpResponse.json({
          items: [],
          total: 0,
          page: 1,
          limit: 100,
        }),
      ),
      http.get(`${API_BASE}/catalog/warehouses`, () =>
        HttpResponse.json([]),
      ),
      http.get(`${API_BASE}/inventory/balances`, () =>
        HttpResponse.json({
          items: [balance],
          total: 1,
          page: 1,
          limit: 20,
        }),
      ),
      http.get(`${API_BASE}/inventory/balances/low-stock`, () =>
        HttpResponse.json([]),
      ),
    );

    renderStockBalances(['inventory.read']);

    expect(await screen.findByText('Widget')).toBeInTheDocument();
    expect(
      screen.queryByRole('link', { name: 'Widget' }),
    ).not.toBeInTheDocument();
    expect(
      await screen.findByText('No low stock alerts.'),
    ).toBeInTheDocument();
  });
});
