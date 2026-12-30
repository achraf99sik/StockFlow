import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  createColumnHelper,
  tableFeatures,
  useTable,
} from '@tanstack/react-table';
import { Download } from 'lucide-react';
import { formatApiError } from '@shared/api/errors.js';
import { downloadCsv } from '@shared/lib/download.js';
import { getPageMeta, updatePageSearch } from '@shared/lib/search.js';
import { Badge } from '@shared/ui/Badge.js';
import { Button } from '@shared/ui/Button.js';
import { DataTable } from '@shared/ui/DataTable.js';
import { PageSummary } from '@shared/ui/PageSummary.js';
import { Pagination } from '@shared/ui/Pagination.js';
import {
  inventoryReportsQueryOptions,
  useExportInventoryReportMutation,
  type InventoryReport,
} from '../api/reporting.queries.js';
import {
  formatReportDateTime,
  reportStockStatusLabel,
} from '../model/reporting.forms.js';
import {
  DEFAULT_REPORT_PAGE_SIZE,
  inventoryReportSearchToQuery,
  reportFiltersToQuery,
  type ReportingSearch,
} from '../model/reporting-search.js';

const inventoryTableFeatures = tableFeatures({});
const inventoryColumnHelper = createColumnHelper<
  typeof inventoryTableFeatures,
  InventoryReport
>();
const EMPTY_REPORTS: InventoryReport[] = [];

export interface InventoryReportPanelProps {
  search: ReportingSearch;
  canExport: boolean;
  onSearchChange: (search: ReportingSearch) => void;
}

export function InventoryReportPanel({
  search,
  canExport,
  onSearchChange,
}: InventoryReportPanelProps) {
  const filters = inventoryReportSearchToQuery(search);
  const reportsQuery = useQuery(inventoryReportsQueryOptions(filters));
  const exportMutation = useExportInventoryReportMutation();
  const [feedback, setFeedback] = useState<string | null>(null);

  const reports = reportsQuery.data?.items ?? EMPTY_REPORTS;
  const total = reportsQuery.data?.total ?? 0;
  const { page, limit, totalPages } = getPageMeta(
    filters,
    total,
    DEFAULT_REPORT_PAGE_SIZE,
  );

  const columns = useMemo(
    () =>
      inventoryColumnHelper.columns([
        inventoryColumnHelper.display({
          id: 'product',
          header: 'Product',
          cell: ({ row }) => row.original.productName,
        }),
        inventoryColumnHelper.display({
          id: 'sku',
          header: 'SKU',
          cell: ({ row }) => <code>{row.original.productSku}</code>,
        }),
        inventoryColumnHelper.display({
          id: 'warehouse',
          header: 'Warehouse',
          cell: ({ row }) => (
            <>
              {row.original.warehouseName}{' '}
              <code>{row.original.warehouseCode}</code>
            </>
          ),
        }),
        inventoryColumnHelper.display({
          id: 'quantity',
          header: 'Quantity',
          cell: ({ row }) => (
            <span className="tabular-nums">{row.original.quantity}</span>
          ),
        }),
        inventoryColumnHelper.display({
          id: 'inventoryValue',
          header: 'Inventory value',
          cell: ({ row }) => (
            <span className="tabular-nums">{row.original.inventoryValue}</span>
          ),
        }),
        inventoryColumnHelper.display({
          id: 'reorderLevel',
          header: 'Reorder level',
          cell: ({ row }) => (
            <span className="tabular-nums">
              {row.original.reorderLevel ?? '—'}
            </span>
          ),
        }),
        inventoryColumnHelper.display({
          id: 'status',
          header: 'Status',
          cell: ({ row }) => (
            <Badge tone={row.original.isLowStock ? 'warning' : 'success'}>
              {reportStockStatusLabel(row.original.isLowStock)}
            </Badge>
          ),
        }),
        inventoryColumnHelper.display({
          id: 'updatedAt',
          header: 'Updated',
          cell: ({ row }) => (
            <time dateTime={row.original.updatedAt}>
              {formatReportDateTime(row.original.updatedAt)}
            </time>
          ),
        }),
      ]),
    [],
  );
  const table = useTable({
    features: inventoryTableFeatures,
    columns,
    data: reports,
  });

  const goToPage = (nextPage: number) => {
    setFeedback(null);
    onSearchChange(updatePageSearch(search, nextPage));
  };

  const exportError = formatApiError(
    exportMutation.error,
    'Failed to export inventory report.',
  );

  return (
    <section>
      <header className="space-y-1">
        <h2>Inventory report</h2>
        <p>
          Current stock quantities, inventory values, and low-stock status for
          active products.
        </p>
      </header>

      <div className="flex flex-wrap items-center gap-3">
        {canExport ? (
          <>
            <Button
              type="button"
              variant="secondary"
              disabled={exportMutation.isPending}
              onClick={() => {
                setFeedback(null);
                exportMutation.mutate(reportFiltersToQuery(search), {
                  onSuccess: (csv) => {
                    downloadCsv(
                      'inventory-report.csv',
                      typeof csv === 'string' ? csv : '',
                    );
                    setFeedback('Inventory report exported.');
                  },
                });
              }}
            >
              <Download aria-hidden="true" className="h-4 w-4" />
              {exportMutation.isPending ? 'Exporting...' : 'Export CSV'}
            </Button>
            <p className="text-xs text-slate-500">
              Exports all rows matching the active report filters.
            </p>
          </>
        ) : (
          <p>
            Exporting the inventory report requires reports.export permission.
          </p>
        )}
      </div>
      {feedback && <p role="status">{feedback}</p>}
      {exportError && <p role="alert">{exportError}</p>}

      {reportsQuery.isPending && (
        <p className="text-slate-500">Loading inventory report...</p>
      )}
      {reportsQuery.isError && (
        <p role="alert">
          {formatApiError(
            reportsQuery.error,
            'Failed to load inventory report.',
          )}
        </p>
      )}
      {reportsQuery.isSuccess && reports.length === 0 && (
        <p className="rounded-xl border border-dashed border-slate-300 bg-slate-50 px-4 py-8 text-center text-slate-500">
          No inventory report rows found.
        </p>
      )}
      {reportsQuery.isSuccess && reports.length > 0 && (
        <>
          <PageSummary
            page={page}
            limit={limit}
            total={total}
            noun="inventory rows"
          />
          <DataTable table={table} />

          <Pagination
            ariaLabel="Inventory report pages"
            page={page}
            totalPages={totalPages}
            onPageChange={goToPage}
          />
        </>
      )}
    </section>
  );
}
