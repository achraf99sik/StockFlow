import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  createColumnHelper,
  tableFeatures,
  useTable,
} from '@tanstack/react-table';
import { formatApiError } from '@shared/api/errors.js';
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

function downloadCsv(filename: string, content: string): void {
  const blob = new Blob([content], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.append(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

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
  const page = filters.page ?? 1;
  const limit = filters.limit ?? DEFAULT_REPORT_PAGE_SIZE;
  const totalPages = Math.max(1, Math.ceil(total / limit));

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
          cell: ({ row }) => row.original.quantity,
        }),
        inventoryColumnHelper.display({
          id: 'inventoryValue',
          header: 'Inventory value',
          cell: ({ row }) => row.original.inventoryValue,
        }),
        inventoryColumnHelper.display({
          id: 'reorderLevel',
          header: 'Reorder level',
          cell: ({ row }) => row.original.reorderLevel ?? '—',
        }),
        inventoryColumnHelper.display({
          id: 'status',
          header: 'Status',
          cell: ({ row }) =>
            reportStockStatusLabel(row.original.isLowStock),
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
    const nextSearch: ReportingSearch = { ...search };
    if (nextPage > 1) {
      nextSearch.page = nextPage;
    } else {
      delete nextSearch.page;
    }
    setFeedback(null);
    onSearchChange(nextSearch);
  };

  const exportError = formatApiError(
    exportMutation.error,
    'Failed to export inventory report.',
  );

  return (
    <section>
      <h2>Inventory report</h2>
      <p>
        Current stock quantities, inventory values, and low-stock status for
        active products.
      </p>

      {canExport ? (
        <button
          type="button"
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
          {exportMutation.isPending ? 'Exporting...' : 'Export CSV'}
        </button>
      ) : (
        <p>
          Exporting the inventory report requires reports.export permission.
        </p>
      )}
      {feedback && <p role="status">{feedback}</p>}
      {exportError && <p role="alert">{exportError}</p>}

      {reportsQuery.isPending && <p>Loading inventory report...</p>}
      {reportsQuery.isError && (
        <p role="alert">
          {formatApiError(
            reportsQuery.error,
            'Failed to load inventory report.',
          )}
        </p>
      )}
      {reportsQuery.isSuccess && reports.length === 0 && (
        <p>No inventory report rows found.</p>
      )}
      {reportsQuery.isSuccess && reports.length > 0 && (
        <>
          <p>
            Showing {(page - 1) * limit + 1}-
            {Math.min(page * limit, total)} of {total} inventory rows.
          </p>
          <table>
            <thead>
              {table.getHeaderGroups().map((headerGroup) => (
                <tr key={headerGroup.id}>
                  {headerGroup.headers.map((header) => (
                    <th key={header.id} scope="col">
                      {header.isPlaceholder ? null : (
                        <table.FlexRender header={header} />
                      )}
                    </th>
                  ))}
                </tr>
              ))}
            </thead>
            <tbody>
              {table.getRowModel().rows.map((row) => (
                <tr key={row.id}>
                  {row.getAllCells().map((cell) => (
                    <td key={cell.id}>
                      <table.FlexRender cell={cell} />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>

          <nav aria-label="Inventory report pages">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => goToPage(page - 1)}
            >
              Previous page
            </button>
            <p>
              Page {page} of {totalPages}
            </p>
            <button
              type="button"
              disabled={page >= totalPages}
              onClick={() => goToPage(page + 1)}
            >
              Next page
            </button>
          </nav>
        </>
      )}
    </section>
  );
}
