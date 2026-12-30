import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  createColumnHelper,
  tableFeatures,
  useTable,
} from '@tanstack/react-table';
import { movementTypeLabel } from '@inventory/model/inventory.forms.js';
import { formatApiError } from '@shared/api/errors.js';
import { DataTable } from '@shared/ui/DataTable.js';
import {
  dashboardQueryOptions,
  type DashboardQuery,
  type DashboardSummary as DashboardSummaryData,
} from '../api/reporting.queries.js';
import { formatReportDateTime } from '../model/reporting.forms.js';

const dashboardTableFeatures = tableFeatures({});
type RecentMovement = DashboardSummaryData['recentMovements'][number];
type StockDistribution = DashboardSummaryData['stockDistribution'][number];

const recentMovementColumnHelper = createColumnHelper<
  typeof dashboardTableFeatures,
  RecentMovement
>();
const distributionColumnHelper = createColumnHelper<
  typeof dashboardTableFeatures,
  StockDistribution
>();

const EMPTY_RECENT_MOVEMENTS: RecentMovement[] = [];
const EMPTY_DISTRIBUTION: StockDistribution[] = [];

export interface DashboardSummaryPanelProps {
  filters: DashboardQuery;
}

export function DashboardSummaryPanel({
  filters,
}: DashboardSummaryPanelProps) {
  const dashboardQuery = useQuery(dashboardQueryOptions(filters));
  const dashboard = dashboardQuery.data;

  const recentMovements =
    dashboard?.recentMovements ?? EMPTY_RECENT_MOVEMENTS;
  const stockDistribution =
    dashboard?.stockDistribution ?? EMPTY_DISTRIBUTION;

  const movementColumns = useMemo(
    () =>
      recentMovementColumnHelper.columns([
        recentMovementColumnHelper.display({
          id: 'occurredAt',
          header: 'Occurred',
          cell: ({ row }) => (
            <time dateTime={row.original.occurredAt}>
              {formatReportDateTime(row.original.occurredAt)}
            </time>
          ),
        }),
        recentMovementColumnHelper.display({
          id: 'type',
          header: 'Type',
          cell: ({ row }) => movementTypeLabel(row.original.type),
        }),
        recentMovementColumnHelper.display({
          id: 'reference',
          header: 'Reference',
          cell: ({ row }) => row.original.reference ?? '—',
        }),
        recentMovementColumnHelper.display({
          id: 'createdBy',
          header: 'Recorded by',
          cell: ({ row }) => row.original.createdByName,
        }),
        recentMovementColumnHelper.display({
          id: 'entryCount',
          header: 'Entries',
          cell: ({ row }) => row.original.entryCount,
        }),
      ]),
    [],
  );
  const movementTable = useTable({
    features: dashboardTableFeatures,
    columns: movementColumns,
    data: recentMovements,
  });

  const distributionColumns = useMemo(
    () =>
      distributionColumnHelper.columns([
        distributionColumnHelper.display({
          id: 'warehouse',
          header: 'Warehouse',
          cell: ({ row }) => row.original.warehouseName,
        }),
        distributionColumnHelper.display({
          id: 'code',
          header: 'Code',
          cell: ({ row }) => <code>{row.original.warehouseCode}</code>,
        }),
        distributionColumnHelper.display({
          id: 'quantity',
          header: 'Quantity',
          cell: ({ row }) => row.original.quantity,
        }),
      ]),
    [],
  );
  const distributionTable = useTable({
    features: dashboardTableFeatures,
    columns: distributionColumns,
    data: stockDistribution,
  });

  return (
    <section>
      <header className="space-y-1">
        <h2>Dashboard</h2>
        <p>Key inventory indicators and recent activity for the selected filters.</p>
      </header>
      {dashboardQuery.isPending && (
        <p className="text-slate-500">Loading dashboard...</p>
      )}
      {dashboardQuery.isError && (
        <p role="alert">
          {formatApiError(
            dashboardQuery.error,
            'Failed to load dashboard summary.',
          )}
        </p>
      )}
      {dashboard && (
        <>
          <dl className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-5">
            <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
              <dt className="text-xs font-medium uppercase tracking-wide text-slate-500">
                Total products
              </dt>
              <dd className="mt-1 text-xl font-semibold tabular-nums text-slate-950">
                {dashboard.totalProducts} ({dashboard.activeProducts} active)
              </dd>
            </div>
            <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
              <dt className="text-xs font-medium uppercase tracking-wide text-slate-500">
                Total warehouses
              </dt>
              <dd className="mt-1 text-xl font-semibold tabular-nums text-slate-950">
                {dashboard.totalWarehouses} ({dashboard.activeWarehouses} active)
              </dd>
            </div>
            <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
              <dt className="text-xs font-medium uppercase tracking-wide text-slate-500">
                Total stock quantity
              </dt>
              <dd className="mt-1 text-xl font-semibold tabular-nums text-slate-950">
                {dashboard.totalStockQuantity}
              </dd>
            </div>
            <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
              <dt className="text-xs font-medium uppercase tracking-wide text-slate-500">
                Inventory value
              </dt>
              <dd className="mt-1 text-xl font-semibold tabular-nums text-slate-950">
                {dashboard.inventoryValue}
              </dd>
            </div>
            <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-4">
              <dt className="text-xs font-medium uppercase tracking-wide text-amber-700">
                Low stock products
              </dt>
              <dd className="mt-1 text-xl font-semibold tabular-nums text-amber-900">
                {dashboard.lowStockCount}
              </dd>
            </div>
          </dl>

          <h3>Recent stock movements</h3>
          {recentMovements.length === 0 ? (
            <p className="rounded-xl border border-dashed border-slate-300 bg-slate-50 px-4 py-6 text-center text-slate-500">
              No recent stock movements.
            </p>
          ) : (
            <DataTable table={movementTable} />
          )}

          <h3>Stock distribution by warehouse</h3>
          {stockDistribution.length === 0 ? (
            <p className="rounded-xl border border-dashed border-slate-300 bg-slate-50 px-4 py-6 text-center text-slate-500">
              No stock distribution data.
            </p>
          ) : (
            <DataTable table={distributionTable} />
          )}
        </>
      )}
    </section>
  );
}
