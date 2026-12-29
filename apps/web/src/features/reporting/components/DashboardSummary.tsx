import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  createColumnHelper,
  tableFeatures,
  useTable,
} from '@tanstack/react-table';
import { movementTypeLabel } from '@inventory/model/inventory.forms.js';
import { formatApiError } from '@shared/api/errors.js';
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
      <h2>Dashboard</h2>
      {dashboardQuery.isPending && <p>Loading dashboard...</p>}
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
          <dl>
            <dt>Total products</dt>
            <dd>
              {dashboard.totalProducts} ({dashboard.activeProducts} active)
            </dd>
            <dt>Total warehouses</dt>
            <dd>
              {dashboard.totalWarehouses} ({dashboard.activeWarehouses} active)
            </dd>
            <dt>Total stock quantity</dt>
            <dd>{dashboard.totalStockQuantity}</dd>
            <dt>Inventory value</dt>
            <dd>{dashboard.inventoryValue}</dd>
            <dt>Low stock products</dt>
            <dd>{dashboard.lowStockCount}</dd>
          </dl>

          <h3>Recent stock movements</h3>
          {recentMovements.length === 0 ? (
            <p>No recent stock movements.</p>
          ) : (
            <table>
              <thead>
                {movementTable.getHeaderGroups().map((headerGroup) => (
                  <tr key={headerGroup.id}>
                    {headerGroup.headers.map((header) => (
                      <th key={header.id} scope="col">
                        {header.isPlaceholder ? null : (
                          <movementTable.FlexRender header={header} />
                        )}
                      </th>
                    ))}
                  </tr>
                ))}
              </thead>
              <tbody>
                {movementTable.getRowModel().rows.map((row) => (
                  <tr key={row.id}>
                    {row.getAllCells().map((cell) => (
                      <td key={cell.id}>
                        <movementTable.FlexRender cell={cell} />
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          )}

          <h3>Stock distribution by warehouse</h3>
          {stockDistribution.length === 0 ? (
            <p>No stock distribution data.</p>
          ) : (
            <table>
              <thead>
                {distributionTable.getHeaderGroups().map((headerGroup) => (
                  <tr key={headerGroup.id}>
                    {headerGroup.headers.map((header) => (
                      <th key={header.id} scope="col">
                        {header.isPlaceholder ? null : (
                          <distributionTable.FlexRender header={header} />
                        )}
                      </th>
                    ))}
                  </tr>
                ))}
              </thead>
              <tbody>
                {distributionTable.getRowModel().rows.map((row) => (
                  <tr key={row.id}>
                    {row.getAllCells().map((cell) => (
                      <td key={cell.id}>
                        <distributionTable.FlexRender cell={cell} />
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </>
      )}
    </section>
  );
}
