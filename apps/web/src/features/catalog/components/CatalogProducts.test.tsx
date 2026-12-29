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
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { HttpResponse, http } from 'msw';
import { useState } from 'react';
import { Provider } from 'react-redux';
import { describe, expect, it } from 'vitest';
import { sessionSlice } from '@auth/index.js';
import { configureApiClient } from '@shared/api/index.js';
import { server } from '@test/setup.js';
import type { CatalogProduct } from '../api/catalog.queries.js';
import type { CatalogProductSearch } from '../model/product-search.js';
import { CatalogProducts } from './CatalogProducts.js';

const API_BASE = `http://localhost:3000${API_PREFIX}`;
const organizationId = '0190f1b2-0000-7000-8000-000000000001';
const memberId = '0190f1b2-0000-7000-8000-000000000002';
const categoryId = '0190f1b2-0000-7000-8000-000000000010';
const productId = '0190f1b2-0000-7000-8000-000000000020';
const secondProductId = '0190f1b2-0000-7000-8000-000000000021';
const createdProductId = '0190f1b2-0000-7000-8000-000000000022';

const category = {
  id: categoryId,
  name: 'Hardware',
  description: 'Tools',
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
  deletedAt: null,
};

function buildProduct(
  id: string,
  sku: string,
  name: string,
  overrides: Partial<CatalogProduct> = {},
): CatalogProduct {
  return {
    id,
    categoryId,
    sku,
    name,
    description: null,
    unit: 'PIECE',
    reorderLevel: '5.000',
    unitCost: '2.500',
    isActive: true,
    version: 0,
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
    deletedAt: null,
    barcodes: [],
    ...overrides,
  };
}

function renderCatalogProducts(permissions: string[]) {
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
    const [search, setSearch] = useState<CatalogProductSearch>({});
    return (
      <CatalogProducts search={search} onSearchChange={setSearch} />
    );
  }

  const rootRoute = createRootRoute({ component: Outlet });
  const productsRoute = createRoute({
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
    routeTree: rootRoute.addChildren([productsRoute, productDetailRoute]),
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

describe('CatalogProducts', () => {
  it('shows products to readers without write-only controls', async () => {
    const product = buildProduct(productId, 'SKU-001', 'Widget', {
      barcodes: [
        {
          id: '0190f1b2-0000-7000-8000-000000000099',
          productId,
          barcode: '123456789',
          createdAt: '2026-01-01T00:00:00.000Z',
        },
      ],
    });

    server.use(
      http.get(`${API_BASE}/catalog/categories`, () =>
        HttpResponse.json([category]),
      ),
      http.get(`${API_BASE}/catalog/products`, () =>
        HttpResponse.json({
          items: [product],
          total: 1,
          page: 1,
          limit: 20,
        }),
      ),
    );

    renderCatalogProducts(['catalog.read']);

    const productLink = await screen.findByRole('link', { name: 'Widget' });
    const productRow = productLink.closest('tr');
    expect(productRow).not.toBeNull();
    expect(within(productRow!).getByText('Hardware')).toBeInTheDocument();
    expect(within(productRow!).getByText('1')).toBeInTheDocument();
    expect(productLink).toHaveAttribute(
      'href',
      `/catalog/products/${productId}`,
    );
    expect(
      screen.queryByRole('heading', { name: 'Add product' }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole('heading', { name: 'Import products' }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: 'Archive Widget' }),
    ).not.toBeInTheDocument();
  });

  it('updates search filters and pagination', async () => {
    const user = userEvent.setup();
    const firstProduct = buildProduct(productId, 'SKU-001', 'First product');
    const secondProduct = buildProduct(
      secondProductId,
      'SKU-002',
      'Second product',
    );
    const widgetProduct = buildProduct(
      createdProductId,
      'SKU-003',
      'Widget special',
    );
    const seenUrls: URL[] = [];

    server.use(
      http.get(`${API_BASE}/catalog/categories`, () =>
        HttpResponse.json([category]),
      ),
      http.get(`${API_BASE}/catalog/products`, ({ request }) => {
        const url = new URL(request.url);
        seenUrls.push(url);
        if (url.searchParams.get('query') === 'widget') {
          return HttpResponse.json({
            items: [widgetProduct],
            total: 1,
            page: 1,
            limit: 20,
          });
        }
        if (url.searchParams.get('page') === '2') {
          return HttpResponse.json({
            items: [secondProduct],
            total: 25,
            page: 2,
            limit: 20,
          });
        }
        return HttpResponse.json({
          items: [firstProduct],
          total: 25,
          page: 1,
          limit: 20,
        });
      }),
    );

    renderCatalogProducts(['catalog.read']);

    expect(await screen.findByText('First product')).toBeInTheDocument();
    expect(screen.getByText('Page 1 of 2')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Next page' }));
    expect(await screen.findByText('Second product')).toBeInTheDocument();
    expect(screen.getByText('Page 2 of 2')).toBeInTheDocument();
    expect(
      seenUrls.some((url) => url.searchParams.get('page') === '2'),
    ).toBe(true);

    await user.type(screen.getByLabelText('Search products'), 'widget');
    await user.click(screen.getByRole('button', { name: 'Apply filters' }));

    expect(await screen.findByText('Widget special')).toBeInTheDocument();
    expect(screen.getByText('Page 1 of 1')).toBeInTheDocument();
    expect(
      seenUrls.some(
        (url) =>
          url.searchParams.get('query') === 'widget' &&
          url.searchParams.get('page') === '1',
      ),
    ).toBe(true);
  });

  it('creates a product with typed optional fields', async () => {
    const user = userEvent.setup();
    const initialProduct = buildProduct(productId, 'SKU-001', 'Existing');
    let createdProduct: CatalogProduct | null = null;
    let postedBody: unknown;

    server.use(
      http.get(`${API_BASE}/catalog/categories`, () =>
        HttpResponse.json([category]),
      ),
      http.get(`${API_BASE}/catalog/products`, () =>
        HttpResponse.json({
          items: createdProduct
            ? [initialProduct, createdProduct]
            : [initialProduct],
          total: createdProduct ? 2 : 1,
          page: 1,
          limit: 20,
        }),
      ),
      http.post(`${API_BASE}/catalog/products`, async ({ request }) => {
        postedBody = await request.json();
        createdProduct = buildProduct(
          createdProductId,
          'SKU-NEW',
          'New product',
          {
            categoryId,
            unit: 'BOX',
            reorderLevel: '4',
            unitCost: '9.5',
          },
        );
        return HttpResponse.json(createdProduct, { status: 201 });
      }),
    );

    renderCatalogProducts(['catalog.read', 'catalog.write']);

    expect(await screen.findByText('Existing')).toBeInTheDocument();
    const addProductSection = screen
      .getByRole('heading', { name: 'Add product' })
      .closest('section')!;
    expect(addProductSection).not.toBeNull();
    await user.type(within(addProductSection).getByLabelText('SKU'), 'SKU-NEW');
    await user.type(
      within(addProductSection).getByLabelText('Product name'),
      'New product',
    );
    await user.selectOptions(
      within(addProductSection).getByLabelText('Category'),
      categoryId,
    );
    await user.selectOptions(
      within(addProductSection).getByLabelText('Unit of measure'),
      'BOX',
    );
    await user.type(
      within(addProductSection).getByLabelText('Reorder level'),
      '4',
    );
    await user.type(
      within(addProductSection).getByLabelText('Unit cost'),
      '9.5',
    );
    await user.click(
      within(addProductSection).getByRole('button', {
        name: 'Create product',
      }),
    );

    await waitFor(() => {
      expect(postedBody).toEqual({
        categoryId,
        sku: 'SKU-NEW',
        name: 'New product',
        unit: 'BOX',
        reorderLevel: 4,
        unitCost: 9.5,
        isActive: true,
      });
    });
    expect(
      await screen.findByText('Product "New product" created.'),
    ).toBeInTheDocument();
    expect(await screen.findByText('New product')).toBeInTheDocument();
  });
});
