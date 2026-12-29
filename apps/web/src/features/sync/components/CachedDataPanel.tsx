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
          cell: ({ row }) => activeLabel(row.original),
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
          cell: ({ row }) => activeLabel(row.original),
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
          cell: ({ row }) =>
            `${row.original.quantity} ${productUnitLabel(
              row.original.productUnit,
            )}`,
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
      <h2>Cached reference data</h2>
      <p>
        Products, warehouses, and stock balances saved in IndexedDB remain
        available for offline operation.
      </p>
      <dl>
        <dt>Last cached</dt>
        <dd>
          {cachedData ? (
            <time dateTime={cachedData.cachedAt}>
              {formatSyncDateTime(cachedData.cachedAt)}
            </time>
          ) : (
            'Never'
          )}
        </dd>
        <dt>Products</dt>
        <dd>{products.length}</dd>
        <dt>Warehouses</dt>
        <dd>{warehouses.length}</dd>
        <dt>Stock balances</dt>
        <dd>{stockBalances.length}</dd>
      </dl>

      <button
        type="button"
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
      </button>
      {!online && <p>Connect to the network to refresh cached data.</p>}
      {feedback && <p role="status">{feedback}</p>}
      {refreshError && <p role="alert">{refreshError}</p>}

      {cachedDataQuery.isPending && <p>Loading cached reference data...</p>}
      {cachedDataQuery.isError && (
        <p role="alert">
          {formatApiError(
            cachedDataQuery.error,
            'Failed to load cached reference data.',
          )}
        </p>
      )}
      {cachedDataQuery.isSuccess && !cachedData && (
        <p>
          No cached reference data stored yet. Refresh cached data while online
          to make products and warehouses available offline.
        </p>
      )}

      {cachedData && (
        <>
          <h3>Cached products</h3>
          {products.length === 0 ? (
            <p>No cached products.</p>
          ) : (
            <table>
              <thead>
                {productTable.getHeaderGroups().map((headerGroup) => (
                  <tr key={headerGroup.id}>
                    {headerGroup.headers.map((header) => (
                      <th key={header.id} scope="col">
                        {header.isPlaceholder ? null : (
                          <productTable.FlexRender header={header} />
                        )}
                      </th>
                    ))}
                  </tr>
                ))}
              </thead>
              <tbody>
                {productTable.getRowModel().rows.map((row) => (
                  <tr key={row.id}>
                    {row.getAllCells().map((cell) => (
                      <td key={cell.id}>
                        <productTable.FlexRender cell={cell} />
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          )}

          <h3>Cached warehouses</h3>
          {warehouses.length === 0 ? (
            <p>No cached warehouses.</p>
          ) : (
            <table>
              <thead>
                {warehouseTable.getHeaderGroups().map((headerGroup) => (
                  <tr key={headerGroup.id}>
                    {headerGroup.headers.map((header) => (
                      <th key={header.id} scope="col">
                        {header.isPlaceholder ? null : (
                          <warehouseTable.FlexRender header={header} />
                        )}
                      </th>
                    ))}
                  </tr>
                ))}
              </thead>
              <tbody>
                {warehouseTable.getRowModel().rows.map((row) => (
                  <tr key={row.id}>
                    {row.getAllCells().map((cell) => (
                      <td key={cell.id}>
                        <warehouseTable.FlexRender cell={cell} />
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          )}

          <h3>Cached stock balances</h3>
          {stockBalances.length === 0 ? (
            <p>No cached stock balances.</p>
          ) : (
            <table>
              <thead>
                {balanceTable.getHeaderGroups().map((headerGroup) => (
                  <tr key={headerGroup.id}>
                    {headerGroup.headers.map((header) => (
                      <th key={header.id} scope="col">
                        {header.isPlaceholder ? null : (
                          <balanceTable.FlexRender header={header} />
                        )}
                      </th>
                    ))}
                  </tr>
                ))}
              </thead>
              <tbody>
                {balanceTable.getRowModel().rows.map((row) => (
                  <tr key={row.id}>
                    {row.getAllCells().map((cell) => (
                      <td key={cell.id}>
                        <balanceTable.FlexRender cell={cell} />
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
