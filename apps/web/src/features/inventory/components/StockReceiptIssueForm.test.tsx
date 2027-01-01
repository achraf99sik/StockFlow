import { API_PREFIX } from '@stockflow/contracts';
import { configureStore } from '@reduxjs/toolkit';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { HttpResponse, http } from 'msw';
import { Provider } from 'react-redux';
import { describe, expect, it } from 'vitest';
import { sessionSlice } from '@auth/index.js';
import { configureApiClient } from '@shared/api/index.js';
import { server } from '@test/setup.js';
import { StockReceiptForm } from './StockReceiptIssueForm.js';

const API_BASE = `http://localhost:3000${API_PREFIX}`;
const organizationId = '0190f1b2-0000-7000-8000-000000000001';
const memberId = '0190f1b2-0000-7000-8000-000000000002';
const productId = '0190f1b2-0000-7000-8000-000000000020';
const warehouseId = '0190f1b2-0000-7000-8000-000000000030';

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

function renderReceiptForm() {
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
      <QueryClientProvider client={queryClient}>
        <StockReceiptForm />
      </QueryClientProvider>
    </Provider>,
  );
}

describe('StockReceiptForm', () => {
  it('records a receipt with an idempotency key and resets the form', async () => {
    const user = userEvent.setup();
    let postedBody: Record<string, unknown> = {};

    server.use(
      http.get(`${API_BASE}/catalog/products`, () =>
        HttpResponse.json({ items: [product], total: 1, page: 1, limit: 100 }),
      ),
      http.get(`${API_BASE}/catalog/warehouses`, () =>
        HttpResponse.json([warehouse]),
      ),
      http.post(`${API_BASE}/inventory/receipts`, async ({ request }) => {
        postedBody = (await request.json()) as Record<string, unknown>;
        return HttpResponse.json(
          {
            id: '0190f1b2-0000-7000-8000-000000000050',
            createdByMemberId: memberId,
            reversalOfId: null,
            reversedById: null,
            type: 'RECEIPT',
            reasonCode: null,
            reversalReason: null,
            reference: 'PO-1',
            notes: null,
            idempotencyKey: postedBody.idempotencyKey,
            occurredAt: '2026-01-02T10:00:00.000Z',
            createdAt: '2026-01-02T10:00:00.000Z',
            entries: [
              {
                id: '0190f1b2-0000-7000-8000-000000000051',
                productId,
                warehouseId,
                delta: '5',
                balanceAfter: '5',
                createdAt: '2026-01-02T10:00:00.000Z',
              },
            ],
          },
          { status: 201 },
        );
      }),
    );

    renderReceiptForm();

    await screen.findByRole('option', { name: 'Widget (SKU-001)' });
    await user.selectOptions(screen.getByLabelText('Product'), productId);
    await user.selectOptions(screen.getByLabelText('Warehouse'), warehouseId);
    await user.type(screen.getByLabelText('Quantity'), '5');
    await user.type(screen.getByLabelText('Reference'), 'PO-1');
    await user.click(screen.getByRole('button', { name: 'Record receipt' }));

    await waitFor(() => {
      expect(Object.keys(postedBody).length).toBeGreaterThan(0);
    });
    expect(postedBody).toMatchObject({
      productId,
      warehouseId,
      quantity: 5,
      reference: 'PO-1',
    });
    expect(typeof postedBody.idempotencyKey).toBe('string');
    expect((postedBody.idempotencyKey as string).length).toBeGreaterThan(0);
    expect(postedBody).not.toHaveProperty('occurredAt');
    expect(await screen.findByText('Receipt recorded.')).toBeInTheDocument();
    expect(screen.getByLabelText('Product')).toHaveValue('');
    expect(screen.getByLabelText('Quantity')).toHaveValue(null);
  });
});
