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
import { downloadCsv } from '@shared/lib/download.js';
import { formatDateTime } from '@shared/lib/format.js';
import { getPageMeta, updatePageSearch } from '@shared/lib/search.js';
import { useIndexById } from '@shared/lib/useIndexById.js';
import { DataTable } from '@shared/ui/DataTable.js';
import {
  FilterActions,
  FilterInput,
  FilterSelect,
} from '@shared/ui/Filters.js';
import { PageSummary } from '@shared/ui/PageSummary.js';
import { Pagination } from '@shared/ui/Pagination.js';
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
  const [draftFrom, setDraftFrom] = useState(isoToDatetimeLocal(search.from));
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
      <FilterInput
        id="movement-filter-from"
        name="from"
        label="From"
        type="datetime-local"
        value={draftFrom}
        onChange={setDraftFrom}
      />

      <FilterInput
        id="movement-filter-to"
        name="to"
        label="To"
        type="datetime-local"
        value={draftTo}
        onChange={setDraftTo}
      />

      <FilterSelect
        id="movement-filter-type"
        name="type"
        label="Movement type"
        value={draftType}
        onChange={(value) => setDraftType(value as StockMovementType | '')}
        placeholder="All types"
        options={MOVEMENT_TYPE_OPTIONS}
      />

      <FilterSelect
        id="movement-filter-product"
        name="productId"
        label="Product"
        value={draftProductId}
        onChange={setDraftProductId}
        placeholder="All products"
        options={products.map((product) => ({
          value: product.id,
          label: `${product.name} (${product.sku})`,
        }))}
      />

      <FilterSelect
        id="movement-filter-warehouse"
        name="warehouseId"
        label="Warehouse"
        value={draftWarehouseId}
        onChange={setDraftWarehouseId}
        placeholder="All warehouses"
        options={warehouses.map((warehouse) => ({
          value: warehouse.id,
          label: `${warehouse.name} (${warehouse.code})`,
        }))}
      />

      <FilterActions
        hasFilters={hasFilters}
        onClear={() => {
          setDraftFrom('');
          setDraftTo('');
          setDraftType('');
          setDraftProductId('');
          setDraftWarehouseId('');
          onSearchChange(clearStockMovementsSearch());
        }}
      />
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
  const { page, limit, totalPages } = getPageMeta(
    filters,
    total,
    DEFAULT_STOCK_PAGE_SIZE,
  );
  const hasFilters = Boolean(
    search.from ||
    search.to ||
    search.type ||
    search.productId ||
    search.warehouseId,
  );

  const productsById = useIndexById(products);
  const warehousesById = useIndexById(warehouses);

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
    [
      canReverse,
      productsById,
      setFeedback,
      setSelectedMovementId,
      warehousesById,
    ],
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
    setSelectedMovementId(null);
    onSearchChange(updatePageSearch(search, nextPage));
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
            <PageSummary
              page={page}
              limit={limit}
              total={total}
              noun="stock movements"
            />
            <DataTable table={table} />

            <Pagination
              ariaLabel="Movement history pages"
              page={page}
              totalPages={totalPages}
              onPageChange={goToPage}
            />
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
