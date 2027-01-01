import { API_PREFIX } from '@stockflow/contracts';
import { configureStore } from '@reduxjs/toolkit';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { HttpResponse, http } from 'msw';
import type { ReactElement } from 'react';
import { Provider } from 'react-redux';
import { describe, expect, it } from 'vitest';
import { sessionSlice } from '@auth/index.js';
import { configureApiClient } from '@shared/api/index.js';
import { server } from '@test/setup.js';
import { StockAdjustmentForm } from './StockAdjustmentForm.js';
import { StockTransferForm } from './StockTransferForm.js';

const API_BASE = `http://localhost:3000${API_PREFIX}`;
const organizationId = '0190f1b2-0000-7000-8000-000000000001';
const memberId = '0190f1b2-0000-7000-8000-000000000002';
const productId = '0190f1b2-0000-7000-8000-000000000020';
const warehouseId = '0190f1b2-0000-7000-8000-000000000030';
const secondWarehouseId = '0190f1b2-0000-7000-8000-000000000031';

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

function buildWarehouse(id: string, code: string, name: string) {
  return {
    id,
    code,
    name,
    description: null,
    isActive: true,
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
    deletedAt: null,
  };
}

const warehouse = buildWarehouse(warehouseId, 'MAIN', 'Main Warehouse');
const secondWarehouse = buildWarehouse(
  secondWarehouseId,
  'EAST',
  'East Warehouse',
);

function movementResponse(
  type: string,
  body: Record<string, unknown>,
  entries: Array<{ productId: string; warehouseId: string; delta: string }>,
) {
  return {
    id: '0190f1b2-0000-7000-8000-000000000050',
    createdByMemberId: memberId,
    reversalOfId: null,
    reversedById: null,
    type,
    reasonCode: body.reasonCode ?? null,
    reversalReason: null,
    reference: body.reference ?? null,
    notes: body.notes ?? null,
    idempotencyKey: body.idempotencyKey,
    occurredAt: '2026-01-02T10:00:00.000Z',
    createdAt: '2026-01-02T10:00:00.000Z',
    entries: entries.map((entry, index) => ({
      id: `0190f1b2-0000-7000-8000-00000000006${index}`,
      ...entry,
      balanceAfter: '5',
      createdAt: '2026-01-02T10:00:00.000Z',
    })),
  };
}

function renderWithProviders(element: ReactElement) {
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
            roles: ['OPERATOR'],
            permissions: ['inventory.read', 'inventory.write'],
          },
        ],
        status: 'authenticated' as const,
      },
    },
  });
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });

  render(
    <Provider store={store}>
      <QueryClientProvider client={queryClient}>{element}</QueryClientProvider>
    </Provider>,
  );
}

function mockReferenceData() {
  server.use(
    http.get(`${API_BASE}/catalog/products`, () =>
      HttpResponse.json({ items: [product], total: 1, page: 1, limit: 100 }),
    ),
    http.get(`${API_BASE}/catalog/warehouses`, () =>
      HttpResponse.json([warehouse, secondWarehouse]),
    ),
  );
}

describe('StockTransferForm', () => {
  it('submits a stock transfer between warehouses and resets the form', async () => {
    const user = userEvent.setup();
    let postedBody: Record<string, unknown> = {};

    mockReferenceData();
    server.use(
      http.post(`${API_BASE}/inventory/transfers`, async ({ request }) => {
        postedBody = (await request.json()) as Record<string, unknown>;
        return HttpResponse.json(
          movementResponse(
            'TRANSFER',
            postedBody,
            [
              {
                productId,
                warehouseId,
                delta: '-2',
              },
              {
                productId,
                warehouseId: secondWarehouseId,
                delta: '2',
              },
            ],
          ),
          { status: 201 },
        );
      }),
    );

    renderWithProviders(<StockTransferForm />);

    await screen.findByRole('option', { name: 'Widget (SKU-001)' });
    await user.selectOptions(screen.getByLabelText('Product'), productId);
    await user.selectOptions(
      screen.getByLabelText('Source warehouse'),
      warehouseId,
    );
    await user.selectOptions(
      screen.getByLabelText('Destination warehouse'),
      secondWarehouseId,
    );
    await user.type(screen.getByLabelText('Quantity'), '2');
    await user.type(screen.getByLabelText('Reference'), 'MOVE-1');
    await user.click(screen.getByRole('button', { name: 'Transfer stock' }));

    await waitFor(() => {
      expect(Object.keys(postedBody).length).toBeGreaterThan(0);
    });
    expect(postedBody).toMatchObject({
      productId,
      sourceWarehouseId: warehouseId,
      destinationWarehouseId: secondWarehouseId,
      quantity: 2,
      reference: 'MOVE-1',
    });
    expect(typeof postedBody.idempotencyKey).toBe('string');
    expect(
      await screen.findByText('Stock transfer recorded.'),
    ).toBeInTheDocument();
    expect(screen.getByLabelText('Product')).toHaveValue('');
    expect(screen.getByLabelText('Source warehouse')).toHaveValue('');
    expect(screen.getByLabelText('Quantity')).toHaveValue(null);
  });
});

describe('StockAdjustmentForm', () => {
  it('submits a signed adjustment with a reason', async () => {
    const user = userEvent.setup();
    let postedBody: Record<string, unknown> = {};

    mockReferenceData();
    server.use(
      http.post(`${API_BASE}/inventory/adjustments`, async ({ request }) => {
        postedBody = (await request.json()) as Record<string, unknown>;
        return HttpResponse.json(
          movementResponse('ADJUSTMENT', postedBody, [
            { productId, warehouseId, delta: '-1.5' },
          ]),
          { status: 201 },
        );
      }),
    );

    renderWithProviders(<StockAdjustmentForm />);

    await screen.findByRole('option', { name: 'Widget (SKU-001)' });
    await user.selectOptions(screen.getByLabelText('Product'), productId);
    await user.selectOptions(screen.getByLabelText('Warehouse'), warehouseId);
    await user.type(screen.getByLabelText('Quantity change'), '-1.5');
    await user.selectOptions(screen.getByLabelText('Reason'), 'DAMAGED');
    await user.type(screen.getByLabelText('Notes'), 'Broken during handling');
    await user.click(
      screen.getByRole('button', { name: 'Record adjustment' }),
    );

    await waitFor(() => {
      expect(Object.keys(postedBody).length).toBeGreaterThan(0);
    });
    expect(postedBody).toMatchObject({
      productId,
      warehouseId,
      quantity: -1.5,
      reasonCode: 'DAMAGED',
      notes: 'Broken during handling',
    });
    expect(typeof postedBody.idempotencyKey).toBe('string');
    expect(
      await screen.findByText('Stock adjustment recorded.'),
    ).toBeInTheDocument();
    expect(screen.getByLabelText('Quantity change')).toHaveValue(null);
    expect(screen.getByLabelText('Reason')).toHaveValue('CORRECTION');
  });
});
