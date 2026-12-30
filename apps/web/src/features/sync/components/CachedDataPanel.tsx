import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  createColumnHelper,
  tableFeatures,
  useTable,
} from '@tanstack/react-table';
import { productUnitLabel } from '@catalog/model/catalog.forms.js';
import type {
  CatalogProduct,
  CatalogWarehouse,
} from '@catalog/api/catalog.queries.js';
import type { InventoryStockBalance } from '@inventory/api/inventory.queries.js';
import { formatApiError } from '@shared/api/errors.js';
import { Badge } from '@shared/ui/Badge.js';
import { Button } from '@shared/ui/Button.js';
import { DataTable } from '@shared/ui/DataTable.js';
import {
  localCachedDataQueryOptions,
  useRefreshCachedDataMutation,
} from '../api/sync.queries.js';
import { formatSyncDateTime } from '../model/sync.forms.js';

const cachedTableFeatures = tableFeatures({});
const cachedProductColumnHelper = createColumnHelper<
  typeof cachedTableFeatures,
  CatalogProduct
>();
const cachedWarehouseColumnHelper = createColumnHelper<
  typeof cachedTableFeatures,
  CatalogWarehouse
>();
const cachedBalanceColumnHelper = createColumnHelper<
  typeof cachedTableFeatures,
  InventoryStockBalance
>();

const EMPTY_PRODUCTS: CatalogProduct[] = [];
const EMPTY_WAREHOUSES: CatalogWarehouse[] = [];
const EMPTY_BALANCES: InventoryStockBalance[] = [];

export interface CachedDataPanelProps {
  organizationId: string;
  online: boolean;
}

function activeLabel(record: {
  isActive: boolean;
  deletedAt: string | null;
}): string {
  if (record.deletedAt) return 'Deleted';
  return record.isActive ? 'Active' : 'Inactive';
}

export function CachedDataPanel({
  organizationId,
  online,
}: CachedDataPanelProps) {
  const cachedDataQuery = useQuery(
    localCachedDataQueryOptions(organizationId),
  );
  const refreshMutation = useRefreshCachedDataMutation(organizationId);
  const [feedback, setFeedback] = useState<string | null>(null);

  const cachedData = cachedDataQuery.data ?? null;
  const products = cachedData?.products ?? EMPTY_PRODUCTS;
  const warehouses = cachedData?.warehouses ?? EMPTY_WAREHOUSES;
  const stockBalances = cachedData?.stockBalances ?? EMPTY_BALANCES;

  const productColumns = useMemo(
    () =>
      cachedProductColumnHelper.columns([
        cachedProductColumnHelper.display({
          id: 'name',
          header: 'Product',
          cell: ({ row }) => row.original.name,
        }),
        cachedProductColumnHelper.display({
          id: 'sku',
          header: 'SKU',
          cell: ({ row }) => row.original.sku,
        }),
        cachedProductColumnHelper.display({
          id: 'unit',
          header: 'Unit',
          cell: ({ row }) => productUnitLabel(row.original.unit),
        }),
        cachedProductColumnHelper.display({
          id: 'status',
          header: 'Status',
          cell: ({ row }) => {
            const label = activeLabel(row.original);
            return (
              <Badge
                tone={
                  label === 'Active'
                    ? 'success'
                    : label === 'Inactive'
                      ? 'warning'
                      : 'neutral'
                }
              >
                {label}
              </Badge>
            );
          },
        }),
      ]),
    [],
  );
  const productTable = useTable({
    features: cachedTableFeatures,
    columns: productColumns,
    data: products,
  });

  const warehouseColumns = useMemo(
    () =>
      cachedWarehouseColumnHelper.columns([
        cachedWarehouseColumnHelper.display({
          id: 'name',
          header: 'Warehouse',
          cell: ({ row }) => row.original.name,
        }),
        cachedWarehouseColumnHelper.display({
          id: 'code',
          header: 'Code',
          cell: ({ row }) => row.original.code,
        }),
        cachedWarehouseColumnHelper.display({
          id: 'status',
          header: 'Status',
          cell: ({ row }) => {
            const label = activeLabel(row.original);
            return (
              <Badge
                tone={
                  label === 'Active'
                    ? 'success'
                    : label === 'Inactive'
                      ? 'warning'
                      : 'neutral'
                }
              >
                {label}
              </Badge>
            );
          },
        }),
      ]),
    [],
  );
  const warehouseTable = useTable({
    features: cachedTableFeatures,
    columns: warehouseColumns,
    data: warehouses,
  });

  const balanceColumns = useMemo(
    () =>
      cachedBalanceColumnHelper.columns([
        cachedBalanceColumnHelper.display({
          id: 'product',
          header: 'Product',
          cell: ({ row }) =>
            `${row.original.productName} (${row.original.productSku})`,
        }),
        cachedBalanceColumnHelper.display({
          id: 'warehouse',
          header: 'Warehouse',
          cell: ({ row }) =>
            `${row.original.warehouseName} (${row.original.warehouseCode})`,
        }),
        cachedBalanceColumnHelper.display({
          id: 'quantity',
          header: 'Quantity',
          cell: ({ row }) => (
            <span className="tabular-nums">
              {row.original.quantity}{' '}
              {productUnitLabel(row.original.productUnit)}
            </span>
          ),
        }),
        cachedBalanceColumnHelper.display({
          id: 'updatedAt',
          header: 'Updated',
          cell: ({ row }) => (
            <time dateTime={row.original.updatedAt}>
              {formatSyncDateTime(row.original.updatedAt)}
            </time>
          ),
        }),
      ]),
    [],
  );
  const balanceTable = useTable({
    features: cachedTableFeatures,
    columns: balanceColumns,
    data: stockBalances,
  });

  const refreshError = formatApiError(
    refreshMutation.error,
    'Failed to refresh cached reference data.',
  );

  return (
    <section>
      <header className="space-y-1">
        <h2>Cached reference data</h2>
        <p>
          Products, warehouses, and stock balances saved in IndexedDB remain
          available for offline operation.
        </p>
      </header>
      <dl className="grid grid-cols-2 gap-3 rounded-xl border border-slate-200 bg-slate-50/70 p-4 sm:grid-cols-4">
        <div>
          <dt className="text-xs font-medium text-slate-500">Last cached</dt>
          <dd className="mt-0.5 font-medium">
            {cachedData ? (
              <time dateTime={cachedData.cachedAt}>
                {formatSyncDateTime(cachedData.cachedAt)}
              </time>
            ) : (
              'Never'
            )}
          </dd>
        </div>
        <div>
          <dt className="text-xs font-medium text-slate-500">Products</dt>
          <dd className="mt-0.5 text-lg font-semibold tabular-nums">
            {products.length}
          </dd>
        </div>
        <div>
          <dt className="text-xs font-medium text-slate-500">Warehouses</dt>
          <dd className="mt-0.5 text-lg font-semibold tabular-nums">
            {warehouses.length}
          </dd>
        </div>
        <div>
          <dt className="text-xs font-medium text-slate-500">
            Stock balances
          </dt>
          <dd className="mt-0.5 text-lg font-semibold tabular-nums">
            {stockBalances.length}
          </dd>
        </div>
      </dl>

      <div className="flex flex-wrap items-center gap-3">
        <Button
          type="button"
          variant="primary"
          disabled={!online || refreshMutation.isPending}
          onClick={() => {
            setFeedback(null);
            refreshMutation.mutate(undefined, {
              onSuccess: () => {
                setFeedback('Cached reference data refreshed.');
              },
            });
          }}
        >
          {refreshMutation.isPending
            ? 'Refreshing cache...'
            : 'Refresh cached data'}
        </Button>
        {!online && (
          <p className="text-sm text-amber-700">
            Connect to the network to refresh cached data.
          </p>
        )}
      </div>
      {feedback && <p role="status">{feedback}</p>}
      {refreshError && <p role="alert">{refreshError}</p>}

      {cachedDataQuery.isPending && (
        <p className="text-slate-500">Loading cached reference data...</p>
      )}
      {cachedDataQuery.isError && (
        <p role="alert">
          {formatApiError(
            cachedDataQuery.error,
            'Failed to load cached reference data.',
          )}
        </p>
      )}
      {cachedDataQuery.isSuccess && !cachedData && (
        <p className="rounded-xl border border-dashed border-slate-300 bg-slate-50 px-4 py-6 text-slate-600">
          No cached reference data stored yet. Refresh cached data while online
          to make products and warehouses available offline.
        </p>
      )}

      {cachedData && (
        <>
          <div className="space-y-2">
            <h3>Cached products</h3>
            {products.length === 0 ? (
              <p className="rounded-xl border border-dashed border-slate-300 bg-slate-50 px-4 py-6 text-center text-slate-500">
                No cached products.
              </p>
            ) : (
              <DataTable table={productTable} />
            )}
          </div>

          <div className="space-y-2">
            <h3>Cached warehouses</h3>
            {warehouses.length === 0 ? (
              <p className="rounded-xl border border-dashed border-slate-300 bg-slate-50 px-4 py-6 text-center text-slate-500">
                No cached warehouses.
              </p>
            ) : (
              <DataTable table={warehouseTable} />
            )}
          </div>

          <div className="space-y-2">
            <h3>Cached stock balances</h3>
            {stockBalances.length === 0 ? (
              <p className="rounded-xl border border-dashed border-slate-300 bg-slate-50 px-4 py-6 text-center text-slate-500">
                No cached stock balances.
              </p>
            ) : (
              <DataTable table={balanceTable} />
            )}
          </div>
        </>
      )}
    </section>
  );
}
