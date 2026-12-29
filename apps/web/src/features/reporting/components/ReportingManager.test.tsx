import { API_PREFIX } from '@stockflow/contracts';
import { configureStore } from '@reduxjs/toolkit';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { HttpResponse, http } from 'msw';
import { useState } from 'react';
import { Provider } from 'react-redux';
import { describe, expect, it, vi } from 'vitest';
import { sessionSlice } from '@auth/index.js';
import { configureApiClient } from '@shared/api/index.js';
import { server } from '@test/setup.js';
import type {
  AuditLog,
  DashboardSummary,
  InventoryReport,
} from '../api/reporting.queries.js';
import type { ReportingSearch } from '../model/reporting-search.js';
import { ReportingManager } from './ReportingManager.js';

const API_BASE = `http://localhost:3000${API_PREFIX}`;
const organizationId = '0190f1b2-0000-7000-8000-000000000001';
const memberId = '0190f1b2-0000-7000-8000-000000000002';
const productId = '0190f1b2-0000-7000-8000-000000000020';
const secondProductId = '0190f1b2-0000-7000-8000-000000000021';
const warehouseId = '0190f1b2-0000-7000-8000-000000000030';
const movementId = '0190f1b2-0000-7000-8000-000000000050';
const auditId = '0190f1b2-0000-7000-8000-000000000070';
const baseTime = '2026-02-01T09:00:00.000Z';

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

const dashboardSummary: DashboardSummary = {
  totalProducts: 3,
  activeProducts: 1,
  totalWarehouses: 2,
  activeWarehouses: 1,
  totalStockQuantity: '12.5',
  inventoryValue: '250.00',
  lowStockCount: 1,
  recentMovements: [
    {
      id: movementId,
      type: 'RECEIPT',
      reference: 'PO-1',
      occurredAt: baseTime,
      createdByMemberId: memberId,
      createdByName: 'Ada Lovelace',
      entryCount: 1,
    },
  ],
  stockDistribution: [
    {
      warehouseId,
      warehouseCode: 'MAIN',
      warehouseName: 'Main Warehouse',
      quantity: '12.5',
    },
  ],
};

const inventoryReport: InventoryReport = {
  productId,
  productSku: 'SKU-001',
  productName: 'Widget',
  warehouseId,
  warehouseCode: 'MAIN',
  warehouseName: 'Main Warehouse',
  quantity: '2',
  inventoryValue: '20.00',
  reorderLevel: '5',
  isLowStock: true,
  updatedAt: baseTime,
};

const secondInventoryReport: InventoryReport = {
  ...inventoryReport,
  productId: secondProductId,
  productSku: 'SKU-002',
  productName: 'Gadget',
  quantity: '10',
  inventoryValue: '230.00',
  reorderLevel: '3',
  isLowStock: false,
};

const auditLog: AuditLog = {
  id: auditId,
  memberId,
  memberName: 'Ada Lovelace',
  requestId: 'req-1',
  action: 'stock.receipt',
  entityType: 'STOCK_MOVEMENT',
  entityId: movementId,
  before: null,
  after: { movementId, quantity: 5 },
  metadata: { source: 'web' },
  ipAddress: '127.0.0.1',
  userAgent: 'Vitest',
  createdAt: baseTime,
};

const secondAuditLog: AuditLog = {
  ...auditLog,
  id: '0190f1b2-0000-7000-8000-000000000071',
  action: 'sync.rejected',
  entityType: 'SYNC_OPERATION',
  entityId: '0190f1b2-0000-7000-8000-000000000080',
  after: { error: 'Insufficient stock' },
};

function mockDashboardAndInventory() {
  const dashboardUrls: URL[] = [];
  const inventoryUrls: URL[] = [];
  server.use(
    http.get(`${API_BASE}/catalog/warehouses`, () =>
      HttpResponse.json([warehouse]),
    ),
    http.get(`${API_BASE}/reporting/dashboard`, ({ request }) => {
      dashboardUrls.push(new URL(request.url));
      return HttpResponse.json(dashboardSummary);
    }),
    http.get(`${API_BASE}/reporting/inventory`, ({ request }) => {
      const url = new URL(request.url);
      inventoryUrls.push(url);
      const page = Number(url.searchParams.get('page') ?? '1');
      return HttpResponse.json({
        items: page === 1 ? [inventoryReport] : [secondInventoryReport],
        total: 25,
        page,
        limit: 20,
      });
    }),
  );
  return { dashboardUrls, inventoryUrls };
}

function renderReportingManager(permissions: string[]) {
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
    const [search, setSearch] = useState<ReportingSearch>({});
    return (
      <ReportingManager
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
}

function sectionFor(heading: string): HTMLElement {
  return screen.getByRole('heading', { name: heading }).closest('section')!;
}

describe('ReportingManager', () => {
  it('shows dashboard metrics, filters reports, paginates, and exports CSV', async () => {
    const user = userEvent.setup();
    const { dashboardUrls, inventoryUrls } = mockDashboardAndInventory();
    const exportUrls: URL[] = [];
    let downloadName: string | undefined;

    const createObjectUrl = vi.fn(() => 'blob:inventory-report');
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
      http.get(`${API_BASE}/reporting/inventory/export`, ({ request }) => {
        exportUrls.push(new URL(request.url));
        return HttpResponse.text('product_sku,quantity\n"SKU-001","2"\n', {
          headers: { 'Content-Type': 'text/csv' },
        });
      }),
    );

    renderReportingManager(['reports.read', 'reports.export']);

    const dashboardSection = sectionFor('Dashboard');
    expect(
      await within(dashboardSection).findByText('3 (1 active)'),
    ).toBeInTheDocument();
    expect(
      within(dashboardSection).getByText('2 (1 active)', {
        selector: 'dd',
      }),
    ).toBeInTheDocument();
    expect(
      within(dashboardSection).getByText('12.5', { selector: 'dd' }),
    ).toBeInTheDocument();
    expect(
      within(dashboardSection).getByText('250.00', { selector: 'dd' }),
    ).toBeInTheDocument();
    expect(
      within(dashboardSection).getByText('1', { selector: 'dd' }),
    ).toBeInTheDocument();
    expect(within(dashboardSection).getByText('PO-1')).toBeInTheDocument();
    expect(
      within(dashboardSection).getByText('Ada Lovelace'),
    ).toBeInTheDocument();
    expect(
      within(dashboardSection).getByText('Main Warehouse'),
    ).toBeInTheDocument();

    const inventorySection = sectionFor('Inventory report');
    expect(
      await within(inventorySection).findByRole('cell', { name: 'Widget' }),
    ).toBeInTheDocument();
    expect(within(inventorySection).getByText('SKU-001')).toBeInTheDocument();
    expect(within(inventorySection).getByText('Low stock')).toBeInTheDocument();
    expect(
      within(inventorySection).getByText('Showing 1-20 of 25 inventory rows.'),
    ).toBeInTheDocument();

    const filtersSection = sectionFor('Report filters');
    await within(filtersSection).findByRole('option', {
      name: 'Main Warehouse (MAIN)',
    });
    await user.selectOptions(
      within(filtersSection).getByLabelText('Warehouse'),
      warehouseId,
    );
    fireEvent.change(within(filtersSection).getByLabelText('From'), {
      target: { value: '2026-02-01T09:00' },
    });
    fireEvent.change(within(filtersSection).getByLabelText('To'), {
      target: { value: '2026-02-02T10:00' },
    });
    await user.click(
      within(filtersSection).getByRole('button', { name: 'Apply filters' }),
    );

    await waitFor(() => {
      expect(
        dashboardUrls.some(
          (url) =>
            url.searchParams.get('warehouseId') === warehouseId &&
            url.searchParams.get('from') ===
              new Date('2026-02-01T09:00').toISOString() &&
            url.searchParams.get('to') ===
              new Date('2026-02-02T10:00').toISOString(),
        ),
      ).toBe(true);
    });
    await waitFor(() => {
      expect(
        inventoryUrls.some(
          (url) =>
            url.searchParams.get('warehouseId') === warehouseId &&
            url.searchParams.get('from') ===
              new Date('2026-02-01T09:00').toISOString() &&
            url.searchParams.get('to') ===
              new Date('2026-02-02T10:00').toISOString() &&
            url.searchParams.get('page') === '1',
        ),
      ).toBe(true);
    });

    await user.click(
      within(inventorySection).getByRole('button', { name: 'Next page' }),
    );
    await waitFor(() => {
      expect(
        inventoryUrls.some(
          (url) =>
            url.searchParams.get('warehouseId') === warehouseId &&
            url.searchParams.get('page') === '2',
        ),
      ).toBe(true);
    });
    expect(
      await within(inventorySection).findByRole('cell', { name: 'Gadget' }),
    ).toBeInTheDocument();
    expect(within(inventorySection).getByText('Normal')).toBeInTheDocument();
    expect(
      within(inventorySection).getByText('Page 2 of 2'),
    ).toBeInTheDocument();

    await user.click(
      within(inventorySection).getByRole('button', { name: 'Export CSV' }),
    );
    await waitFor(() => {
      expect(exportUrls).toHaveLength(1);
    });
    expect(exportUrls[0]?.pathname).toBe(
      `${API_PREFIX}/reporting/inventory/export`,
    );
    expect(exportUrls[0]?.searchParams.get('warehouseId')).toBe(warehouseId);
    expect(exportUrls[0]?.searchParams.get('from')).toBe(
      new Date('2026-02-01T09:00').toISOString(),
    );
    expect(exportUrls[0]?.searchParams.get('to')).toBe(
      new Date('2026-02-02T10:00').toISOString(),
    );
    expect(downloadName).toBe('inventory-report.csv');
    expect(createObjectUrl).toHaveBeenCalled();
    expect(revokeObjectUrl).toHaveBeenCalled();
    expect(
      await within(inventorySection).findByText(
        'Inventory report exported.',
      ),
    ).toBeInTheDocument();

    clickSpy.mockRestore();
  });

  it('validates audit filters, paginates audit history, and inspects changes', async () => {
    const user = userEvent.setup();
    mockDashboardAndInventory();
    const auditUrls: URL[] = [];

    server.use(
      http.get(`${API_BASE}/reporting/audit`, ({ request }) => {
        const url = new URL(request.url);
        auditUrls.push(url);
        const page = Number(url.searchParams.get('page') ?? '1');
        return HttpResponse.json({
          items: page === 1 ? [auditLog] : [secondAuditLog],
          total: 25,
          page,
          limit: 20,
        });
      }),
    );

    renderReportingManager(['reports.read', 'audit.read']);

    const auditSection = sectionFor('Audit history');
    expect(
      await within(auditSection).findByText('Ada Lovelace'),
    ).toBeInTheDocument();
    expect(within(auditSection).getByText('stock.receipt')).toBeInTheDocument();
    expect(
      within(auditSection).getByText('STOCK_MOVEMENT'),
    ).toBeInTheDocument();
    expect(
      within(auditSection).getByText(
        'Showing 1-20 of 25 audit entries.',
      ),
    ).toBeInTheDocument();

    await user.click(
      within(auditSection).getByText('Inspect audit entry'),
    );
    expect(within(auditSection).getByText('127.0.0.1')).toBeInTheDocument();
    expect(
      within(auditSection).getByText(/"movementId": "0190f1b2/),
    ).toBeInTheDocument();
    expect(
      within(auditSection).getByText(/"source": "web"/),
    ).toBeInTheDocument();

    await user.type(
      within(auditSection).getByLabelText('Member ID'),
      'not-a-uuid',
    );
    await user.click(
      within(auditSection).getByRole('button', {
        name: 'Apply audit filters',
      }),
    );
    expect(
      await within(auditSection).findByText(
        'Member ID must be a valid UUID.',
      ),
    ).toBeInTheDocument();
    expect(auditUrls).toHaveLength(1);

    await user.clear(within(auditSection).getByLabelText('Member ID'));
    await user.type(
      within(auditSection).getByLabelText('Member ID'),
      memberId,
    );
    await user.type(
      within(auditSection).getByLabelText('Action'),
      ' stock ',
    );
    await user.type(
      within(auditSection).getByLabelText('Entity type'),
      'STOCK_MOVEMENT',
    );
    await user.click(
      within(auditSection).getByRole('button', {
        name: 'Apply audit filters',
      }),
    );

    await waitFor(() => {
      expect(
        auditUrls.some(
          (url) =>
            url.searchParams.get('memberId') === memberId &&
            url.searchParams.get('action') === 'stock' &&
            url.searchParams.get('entityType') === 'STOCK_MOVEMENT' &&
            url.searchParams.get('page') === '1',
        ),
      ).toBe(true);
    });

    await user.click(
      within(auditSection).getByRole('button', { name: 'Next page' }),
    );
    await waitFor(() => {
      expect(
        auditUrls.some(
          (url) =>
            url.searchParams.get('memberId') === memberId &&
            url.searchParams.get('action') === 'stock' &&
            url.searchParams.get('page') === '2',
        ),
      ).toBe(true);
    });
    expect(
      await within(auditSection).findByText('sync.rejected'),
    ).toBeInTheDocument();
    expect(within(auditSection).getByText('Page 2 of 2')).toBeInTheDocument();

    await user.click(
      within(auditSection).getByRole('button', {
        name: 'Clear audit filters',
      }),
    );
    await waitFor(() => {
      expect(
        auditUrls.some(
          (url) =>
            !url.searchParams.has('memberId') &&
            !url.searchParams.has('action') &&
            !url.searchParams.has('entityType') &&
            url.searchParams.get('page') === '1',
        ),
      ).toBe(true);
    });
  });

  it('gates CSV export and audit history by permissions', async () => {
    mockDashboardAndInventory();
    const auditUrls: URL[] = [];
    server.use(
      http.get(`${API_BASE}/reporting/audit`, ({ request }) => {
        auditUrls.push(new URL(request.url));
        return HttpResponse.json({
          items: [],
          total: 0,
          page: 1,
          limit: 20,
        });
      }),
    );

    renderReportingManager(['reports.read']);

    const inventorySection = sectionFor('Inventory report');
    expect(
      await within(inventorySection).findByRole('cell', { name: 'Widget' }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: 'Export CSV' }),
    ).not.toBeInTheDocument();
    expect(
      within(inventorySection).getByText(
        'Exporting the inventory report requires reports.export permission.',
      ),
    ).toBeInTheDocument();

    expect(
      await screen.findByText(
        'You do not have permission to view audit history.',
      ),
    ).toBeInTheDocument();
    expect(auditUrls).toHaveLength(0);
  });
});
