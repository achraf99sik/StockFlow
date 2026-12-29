import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  createColumnHelper,
  tableFeatures,
  useTable,
} from '@tanstack/react-table';
import { useHasPermission } from '@auth/index.js';
import { productUnitLabel } from '@catalog/model/catalog.forms.js';
import { formatApiError } from '@shared/api/errors.js';
import { formatDateTime } from '@shared/lib/format.js';
import {
  movementHistoryQueryOptions,
  useExportMovementsMutation,
  type InventoryMovement,
  type StockMovementType,
} from '../api/inventory.queries.js';
import {
  MOVEMENT_TYPE_OPTIONS,
  adjustmentReasonLabel,
  formatStockDelta,
  isoToDatetimeLocal,
  movementTypeLabel,
  datetimeLocalToIso,
} from '../model/inventory.forms.js';
import {
  DEFAULT_STOCK_PAGE_SIZE,
  clearStockMovementsSearch,
  stockMovementsSearchToQuery,
  type StockMovementsSearch,
} from '../model/stock-search.js';
import { useStockReferenceData } from '../model/useStockReferenceData.js';
import { ReverseMovementForm } from './ReverseMovementForm.js';

const movementTableFeatures = tableFeatures({});
const movementColumnHelper = createColumnHelper<
  typeof movementTableFeatures,
  InventoryMovement
>();
const EMPTY_MOVEMENTS: InventoryMovement[] = [];

export interface StockMovementsProps {
  search: StockMovementsSearch;
  onSearchChange: (search: StockMovementsSearch) => void;
}

function movementStatusLabel(movement: InventoryMovement): string {
  if (movement.reversalOfId) return 'Reversal';
  if (movement.reversedById) return 'Reversed';
  return 'Posted';
}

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

interface MovementFiltersProps {
  search: StockMovementsSearch;
  products: ReturnType<typeof useStockReferenceData>['products'];
  warehouses: ReturnType<typeof useStockReferenceData>['warehouses'];
  hasFilters: boolean;
  onSearchChange: (search: StockMovementsSearch) => void;
}

function MovementFilters({
  search,
  products,
  warehouses,
  hasFilters,
  onSearchChange,
}: MovementFiltersProps) {
  const [draftFrom, setDraftFrom] = useState(
    isoToDatetimeLocal(search.from),
  );
  const [draftTo, setDraftTo] = useState(isoToDatetimeLocal(search.to));
  const [draftType, setDraftType] = useState<StockMovementType | ''>(
    search.type ?? '',
  );
  const [draftProductId, setDraftProductId] = useState(search.productId ?? '');
  const [draftWarehouseId, setDraftWarehouseId] = useState(
    search.warehouseId ?? '',
  );

  return (
    <form
      role="search"
      onSubmit={(event) => {
        event.preventDefault();
        const from = datetimeLocalToIso(draftFrom);
        const to = datetimeLocalToIso(draftTo);
        onSearchChange({
          ...(from ? { from } : {}),
          ...(to ? { to } : {}),
          ...(draftType ? { type: draftType } : {}),
          ...(draftProductId ? { productId: draftProductId } : {}),
          ...(draftWarehouseId ? { warehouseId: draftWarehouseId } : {}),
        });
      }}
    >
      <div>
        <label htmlFor="movement-filter-from">From</label>
        <input
          id="movement-filter-from"
          name="from"
          type="datetime-local"
          value={draftFrom}
          onChange={(event) => setDraftFrom(event.target.value)}
        />
      </div>

      <div>
        <label htmlFor="movement-filter-to">To</label>
        <input
          id="movement-filter-to"
          name="to"
          type="datetime-local"
          value={draftTo}
          onChange={(event) => setDraftTo(event.target.value)}
        />
      </div>

      <div>
        <label htmlFor="movement-filter-type">Movement type</label>
        <select
          id="movement-filter-type"
          name="type"
          value={draftType}
          onChange={(event) =>
            setDraftType(event.target.value as StockMovementType | '')
          }
        >
          <option value="">All types</option>
          {MOVEMENT_TYPE_OPTIONS.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label htmlFor="movement-filter-product">Product</label>
        <select
          id="movement-filter-product"
          name="productId"
          value={draftProductId}
          onChange={(event) => setDraftProductId(event.target.value)}
        >
          <option value="">All products</option>
          {products.map((product) => (
            <option key={product.id} value={product.id}>
              {product.name} ({product.sku})
            </option>
          ))}
        </select>
      </div>

      <div>
        <label htmlFor="movement-filter-warehouse">Warehouse</label>
        <select
          id="movement-filter-warehouse"
          name="warehouseId"
          value={draftWarehouseId}
          onChange={(event) => setDraftWarehouseId(event.target.value)}
        >
          <option value="">All warehouses</option>
          {warehouses.map((warehouse) => (
            <option key={warehouse.id} value={warehouse.id}>
              {warehouse.name} ({warehouse.code})
            </option>
          ))}
        </select>
      </div>

      <button type="submit">Apply filters</button>
      {hasFilters && (
        <button
          type="button"
          onClick={() => {
            setDraftFrom('');
            setDraftTo('');
            setDraftType('');
            setDraftProductId('');
            setDraftWarehouseId('');
            onSearchChange(clearStockMovementsSearch());
          }}
        >
          Clear filters
        </button>
      )}
    </form>
  );
}

export function StockMovements({
  search,
  onSearchChange,
}: StockMovementsProps) {
  const canReverse = useHasPermission('inventory.reverse');
  const filters = stockMovementsSearchToQuery(search);
  const { products, warehouses, productsQuery, warehousesQuery } =
    useStockReferenceData('ALL');
  const movementsQuery = useQuery(movementHistoryQueryOptions(filters));
  const exportMutation = useExportMovementsMutation();
  const [feedback, setFeedback] = useState<string | null>(null);
  const [selectedMovementId, setSelectedMovementId] = useState<string | null>(
    null,
  );

  const movements = movementsQuery.data?.items ?? EMPTY_MOVEMENTS;
  const total = movementsQuery.data?.total ?? 0;
  const page = filters.page ?? 1;
  const limit = filters.limit ?? DEFAULT_STOCK_PAGE_SIZE;
  const totalPages = Math.max(1, Math.ceil(total / limit));
  const hasFilters = Boolean(
    search.from ||
      search.to ||
      search.type ||
      search.productId ||
      search.warehouseId,
  );

  const productsById = useMemo(
    () => new Map(products.map((product) => [product.id, product])),
    [products],
  );
  const warehousesById = useMemo(
    () => new Map(warehouses.map((warehouse) => [warehouse.id, warehouse])),
    [warehouses],
  );

  const columns = useMemo(
    () =>
      movementColumnHelper.columns([
        movementColumnHelper.display({
          id: 'occurredAt',
          header: 'Occurred',
          cell: ({ row }) => (
            <time dateTime={row.original.occurredAt}>
              {formatDateTime(row.original.occurredAt)}
            </time>
          ),
        }),
        movementColumnHelper.display({
          id: 'type',
          header: 'Type',
          cell: ({ row }) => (
            <>
              {movementTypeLabel(row.original.type)}
              {row.original.reversalOfId ? ' (reversal)' : ''}
            </>
          ),
        }),
        movementColumnHelper.display({
          id: 'status',
          header: 'Status',
          cell: ({ row }) => movementStatusLabel(row.original),
        }),
        movementColumnHelper.display({
          id: 'entries',
          header: 'Entries',
          cell: ({ row }) => (
            <ul>
              {row.original.entries.map((entry) => {
                const product = productsById.get(entry.productId);
                const warehouse = warehousesById.get(entry.warehouseId);
                const productLabel = product
                  ? `${product.name} (${product.sku})`
                  : `Product ${entry.productId}`;
                const warehouseLabel = warehouse
                  ? `${warehouse.name} (${warehouse.code})`
                  : `Warehouse ${entry.warehouseId}`;
                const unit = product
                  ? ` ${productUnitLabel(product.unit)}`
                  : '';
                return (
                  <li key={entry.id}>
                    <strong>{productLabel}</strong> at {warehouseLabel}:{' '}
                    {formatStockDelta(entry.delta)}
                    {unit}; balance {entry.balanceAfter}
                    {unit}
                  </li>
                );
              })}
            </ul>
          ),
        }),
        movementColumnHelper.display({
          id: 'reason',
          header: 'Reason',
          cell: ({ row }) => {
            const movement = row.original;
            const parts: string[] = [];
            if (movement.reasonCode) {
              parts.push(adjustmentReasonLabel(movement.reasonCode));
            }
            if (movement.reversalReason) {
              parts.push(`Reversal: ${movement.reversalReason}`);
            }
            return parts.length > 0 ? parts.join(' — ') : '—';
          },
        }),
        movementColumnHelper.display({
          id: 'reference',
          header: 'Reference',
          cell: ({ row }) => row.original.reference ?? '—',
        }),
        movementColumnHelper.display({
          id: 'notes',
          header: 'Notes',
          cell: ({ row }) => row.original.notes ?? '—',
        }),
        ...(canReverse
          ? [
              movementColumnHelper.display({
                id: 'actions',
                header: 'Actions',
                cell: ({ row }) => {
                  const movement = row.original;
                  if (
                    movement.reversalOfId !== null ||
                    movement.reversedById !== null
                  ) {
                    return '—';
                  }
                  return (
                    <button
                      type="button"
                      aria-label={`Reverse movement ${movement.id}`}
                      onClick={() => {
                        setFeedback(null);
                        setSelectedMovementId(movement.id);
                      }}
                    >
                      Reverse
                    </button>
                  );
                },
              }),
            ]
          : []),
      ]),
    [canReverse, productsById, warehousesById],
  );
  const table = useTable({
    features: movementTableFeatures,
    columns,
    data: movements,
  });

  const selectedMovement = movements.find(
    (movement) => movement.id === selectedMovementId,
  );
  const exportError = formatApiError(
    exportMutation.error,
    'Failed to export movement history.',
  );

  const goToPage = (nextPage: number) => {
    const nextSearch: StockMovementsSearch = { ...search };
    if (nextPage > 1) {
      nextSearch.page = nextPage;
    } else {
      delete nextSearch.page;
    }
    setSelectedMovementId(null);
    onSearchChange(nextSearch);
  };

  return (
    <>
      <section>
        <h2>Movement history</h2>
        {feedback && <p role="status">{feedback}</p>}

        <MovementFilters
          key={`${search.from ?? ''}|${search.to ?? ''}|${
            search.type ?? ''
          }|${search.productId ?? ''}|${search.warehouseId ?? ''}`}
          search={search}
          products={products}
          warehouses={warehouses}
          hasFilters={hasFilters}
          onSearchChange={(nextSearch) => {
            setSelectedMovementId(null);
            onSearchChange(nextSearch);
          }}
        />

        <button
          type="button"
          disabled={exportMutation.isPending}
          onClick={() => {
            setFeedback(null);
            exportMutation.mutate(filters, {
              onSuccess: (csv) =>
                downloadCsv(
                  'stock-movements.csv',
                  typeof csv === 'string' ? csv : '',
                ),
            });
          }}
        >
          {exportMutation.isPending ? 'Exporting...' : 'Export CSV'}
        </button>
        {exportError && <p role="alert">{exportError}</p>}

        {(productsQuery.isError || warehousesQuery.isError) && (
          <p role="alert">
            {formatApiError(
              productsQuery.error ?? warehousesQuery.error,
              'Failed to load filter options.',
            )}
          </p>
        )}
        {movementsQuery.isPending && <p>Loading movement history...</p>}
        {movementsQuery.isError && (
          <p role="alert">
            {formatApiError(
              movementsQuery.error,
              'Failed to load movement history.',
            )}
          </p>
        )}
        {movementsQuery.isSuccess && movements.length === 0 && (
          <p>No stock movements found.</p>
        )}
        {movementsQuery.isSuccess && movements.length > 0 && (
          <>
            <p>
              Showing {(page - 1) * limit + 1}-
              {Math.min(page * limit, total)} of {total} stock movements.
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

            <nav aria-label="Movement history pages">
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

        {canReverse &&
          selectedMovement &&
          selectedMovement.reversalOfId === null &&
          selectedMovement.reversedById === null && (
            <ReverseMovementForm
              key={selectedMovement.id}
              movement={selectedMovement}
              onSuccess={() => {
                setSelectedMovementId(null);
                setFeedback('Stock movement reversed.');
              }}
              onCancel={() => setSelectedMovementId(null)}
            />
          )}
      </section>
    </>
  );
}
