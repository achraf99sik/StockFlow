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
import { BarcodeManager } from './BarcodeManager.js';

const API_BASE = `http://localhost:3000${API_PREFIX}`;
const organizationId = '0190f1b2-0000-7000-8000-000000000001';
const memberId = '0190f1b2-0000-7000-8000-000000000002';
const productId = '0190f1b2-0000-7000-8000-000000000020';
const existingBarcodeId = '0190f1b2-0000-7000-8000-000000000030';

function renderBarcodeManager(permissions: string[]) {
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

  render(
    <Provider store={store}>
      <QueryClientProvider client={queryClient}>
        <BarcodeManager productId={productId} />
      </QueryClientProvider>
    </Provider>,
  );
}

describe('BarcodeManager', () => {
  it('lists barcodes without write controls for readers', async () => {
    server.use(
      http.get(`${API_BASE}/catalog/products/${productId}/barcodes`, () =>
        HttpResponse.json([
          {
            id: existingBarcodeId,
            productId,
            barcode: '111222333',
            createdAt: '2026-01-01T00:00:00.000Z',
          },
        ]),
      ),
    );

    renderBarcodeManager(['catalog.read']);

    expect(await screen.findByText('111222333')).toBeInTheDocument();
    expect(
      screen.queryByRole('heading', { name: 'Add barcode' }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: /Delete barcode/ }),
    ).not.toBeInTheDocument();
  });

  it('adds and deletes barcodes for writers', async () => {
    const user = userEvent.setup();
    let barcodes = [
      {
        id: existingBarcodeId,
        productId,
        barcode: '111222333',
        createdAt: '2026-01-01T00:00:00.000Z',
      },
    ];
    let postedBody: unknown;
    let deletedPath: string | null = null;

    server.use(
      http.get(`${API_BASE}/catalog/products/${productId}/barcodes`, () =>
        HttpResponse.json(barcodes),
      ),
      http.post(
        `${API_BASE}/catalog/products/${productId}/barcodes`,
        async ({ request }) => {
          postedBody = await request.json();
          const created = {
            id: '0190f1b2-0000-7000-8000-000000000031',
            productId,
            barcode: '444555666',
            createdAt: '2026-01-02T00:00:00.000Z',
          };
          barcodes = [...barcodes, created];
          return HttpResponse.json(created, { status: 201 });
        },
      ),
      http.delete(
        `${API_BASE}/catalog/products/${productId}/barcodes/:barcodeId`,
        ({ request }) => {
          deletedPath = new URL(request.url).pathname;
          barcodes = barcodes.filter(
            (barcode) => barcode.id !== existingBarcodeId,
          );
          return new HttpResponse(null, { status: 204 });
        },
      ),
    );

    renderBarcodeManager(['catalog.read', 'catalog.write']);

    expect(await screen.findByText('111222333')).toBeInTheDocument();

    await user.type(screen.getByLabelText('Barcode'), ' 444555666 ');
    await user.click(screen.getByRole('button', { name: 'Add barcode' }));

    await waitFor(() => {
      expect(postedBody).toEqual({ barcode: '444555666' });
    });
    expect(
      await screen.findByText('Barcode "444555666" added.'),
    ).toBeInTheDocument();
    expect(await screen.findByText('444555666')).toBeInTheDocument();

    await user.click(
      screen.getByRole('button', { name: 'Delete barcode 111222333' }),
    );

    await waitFor(() => {
      expect(deletedPath).toBe(
        `${API_PREFIX}/catalog/products/${productId}/barcodes/${existingBarcodeId}`,
      );
    });
    expect(
      await screen.findByText('Barcode "111222333" deleted.'),
    ).toBeInTheDocument();
    await waitFor(() => {
      expect(screen.queryByText('111222333')).not.toBeInTheDocument();
    });
  });
});
