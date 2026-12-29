import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  createColumnHelper,
  tableFeatures,
  useTable,
} from '@tanstack/react-table';
import { useHasPermission } from '@auth/index.js';
import { productUnitLabel } from '@catalog/model/catalog.forms.js';
import type {
  CatalogProduct,
  CatalogWarehouse,
} from '@catalog/api/catalog.queries.js';
import { useStockReferenceData } from '@inventory/model/useStockReferenceData.js';
import { formatApiError } from '@shared/api/errors.js';
import {
  countDifferencesQueryOptions,
  useApproveInventoryCountMutation,
  type CountingAttempt,
  type CountingSession,
} from '../api/counting.queries.js';
import {
  countingStatusLabel,
  formatCountDateTime,
  formatSignedDecimal,
  itemCountedQuantity,
  itemDifference,
  summarizeCountSession,
  type CountingItem,
} from '../model/counting.forms.js';
import { CancelCountForm } from './CancelCountForm.js';
import { RecordQuantityForm } from './RecordQuantityForm.js';

const countItemTableFeatures = tableFeatures({});
const countItemColumnHelper = createColumnHelper<
  typeof countItemTableFeatures,
  CountingItem
>();

export interface ActiveInventoryCountProps {
  session: CountingSession;
  onAttemptRecorded: (attempt: CountingAttempt) => void;
  onApproved: () => void;
  onCancelled: () => void;
}

function productLabel(
  productsById: ReadonlyMap<string, CatalogProduct>,
  productId: string,
): string {
  const product = productsById.get(productId);
  return product ? `${product.name} (${product.sku})` : `Product ${productId}`;
}

function productUnit(
  productsById: ReadonlyMap<string, CatalogProduct>,
  productId: string,
): string {
  const product = productsById.get(productId);
  return product ? productUnitLabel(product.unit) : '';
}

function warehouseLabel(
  warehousesById: ReadonlyMap<string, CatalogWarehouse>,
  warehouseId: string,
): string {
  const warehouse = warehousesById.get(warehouseId);
  return warehouse
    ? `${warehouse.name} (${warehouse.code})`
    : `Warehouse ${warehouseId}`;
}

export function ActiveInventoryCount({
  session,
  onAttemptRecorded,
  onApproved,
  onCancelled,
}: ActiveInventoryCountProps) {
  const canWrite = useHasPermission('counting.write');
  const canApprove = useHasPermission('counting.approve');
  const { products, warehouses, productsQuery, warehousesQuery } =
    useStockReferenceData('ALL');
  const differencesQuery = useQuery(countDifferencesQueryOptions(session.id));
  const approveMutation = useApproveInventoryCountMutation();
  const [selectedItemId, setSelectedItemId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [showCancel, setShowCancel] = useState(false);
  const [showApproveConfirm, setShowApproveConfirm] = useState(false);

  const productsById = useMemo(
    () => new Map(products.map((product) => [product.id, product])),
    [products],
  );
  const warehousesById = useMemo(
    () => new Map(warehouses.map((warehouse) => [warehouse.id, warehouse])),
    [warehouses],
  );

  const summary = useMemo(
    () => summarizeCountSession(session),
    [session],
  );
  const differences = differencesQuery.data ?? [];
  const differenceVarianceCount = differences.filter(
    (difference) => Number(difference.difference) !== 0,
  ).length;

  const selectedItem = selectedItemId
    ? (session.items.find((item) => item.id === selectedItemId) ?? null)
    : null;

  const columns = useMemo(
    () =>
      countItemColumnHelper.columns([
        countItemColumnHelper.display({
          id: 'product',
          header: 'Product',
          cell: ({ row }) =>
            productLabel(productsById, row.original.productId),
        }),
        countItemColumnHelper.display({
          id: 'snapshot',
          header: 'Snapshot',
          cell: ({ row }) => {
            const unit = productUnit(productsById, row.original.productId);
            return `${row.original.snapshotQuantity}${unit ? ` ${unit}` : ''}`;
          },
        }),
        countItemColumnHelper.display({
          id: 'counted',
          header: 'Counted',
          cell: ({ row }) => {
            const counted = itemCountedQuantity(row.original);
            if (counted === null) return 'Not counted';
            const unit = productUnit(productsById, row.original.productId);
            return `${counted}${unit ? ` ${unit}` : ''}`;
          },
        }),
        countItemColumnHelper.display({
          id: 'difference',
          header: 'Difference',
          cell: ({ row }) => {
            const difference = itemDifference(row.original);
            return difference === null
              ? '—'
              : formatSignedDecimal(difference);
          },
        }),
        countItemColumnHelper.display({
          id: 'attempts',
          header: 'Attempts',
          cell: ({ row }) => row.original.attempts.length,
        }),
        ...(canWrite
          ? [
              countItemColumnHelper.display({
                id: 'actions',
                header: 'Actions',
                cell: ({ row }) => {
                  const item = row.original;
                  const label = productLabel(productsById, item.productId);
                  const counted = itemCountedQuantity(item) !== null;
                  return (
                    <button
                      type="button"
                      aria-label={`Record count for ${label}`}
                      onClick={() => {
                        setFeedback(null);
                        setSelectedItemId(item.id);
                        setShowCancel(false);
                        setShowApproveConfirm(false);
                      }}
                    >
                      {counted ? 'Recount' : 'Record count'}
                    </button>
                  );
                },
              }),
            ]
          : []),
      ]),
    [canWrite, productsById],
  );
  const table = useTable({
    features: countItemTableFeatures,
    columns,
    data: session.items,
  });

  const referenceError =
    productsQuery.isError || warehousesQuery.isError
      ? formatApiError(
          productsQuery.error ?? warehousesQuery.error,
          'Failed to load product and warehouse details.',
        )
      : null;
  const approveError = formatApiError(
    approveMutation.error,
    'Failed to approve inventory count.',
  );

  return (
    <>
      <section>
        <h2>{session.name}</h2>
        <dl>
          <dt>Warehouse</dt>
          <dd>{warehouseLabel(warehousesById, session.warehouseId)}</dd>
          <dt>Status</dt>
          <dd>{countingStatusLabel(session.status)}</dd>
          <dt>Started</dt>
          <dd>
            <time dateTime={session.startedAt ?? session.createdAt}>
              {formatCountDateTime(session.startedAt ?? session.createdAt)}
            </time>
          </dd>
          <dt>Progress</dt>
          <dd>
            {summary.recordedItems} of {summary.totalItems} items counted
          </dd>
        </dl>

        {feedback && <p role="status">{feedback}</p>}
        {referenceError && <p role="alert">{referenceError}</p>}
        {approveError && <p role="alert">{approveError}</p>}

        {canApprove && (
          <div>
            {showApproveConfirm ? (
              <section>
                <h3>Approve inventory count</h3>
                <p>
                  This will post stock adjustments for{' '}
                  {summary.varianceCount} item
                  {summary.varianceCount === 1 ? '' : 's'} with a variance and
                  close the count. This action cannot be undone.
                </p>
                <button
                  type="button"
                  disabled={approveMutation.isPending}
                  onClick={() => {
                    setFeedback(null);
                    approveMutation.mutate(
                      { sessionId: session.id },
                      { onSuccess: onApproved },
                    );
                  }}
                >
                  {approveMutation.isPending
                    ? 'Approving...'
                    : 'Confirm approval'}
                </button>
                <button
                  type="button"
                  disabled={approveMutation.isPending}
                  onClick={() => setShowApproveConfirm(false)}
                >
                  Back
                </button>
              </section>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setShowApproveConfirm(true);
                  setShowCancel(false);
                }}
              >
                Approve count adjustments
              </button>
            )}
          </div>
        )}

        {canWrite && (
          <div>
            {showCancel ? (
              <CancelCountForm
                sessionId={session.id}
                onCancelled={onCancelled}
                onKeepCounting={() => setShowCancel(false)}
              />
            ) : (
              <button
                type="button"
                onClick={() => {
                  setShowCancel(true);
                  setShowApproveConfirm(false);
                }}
              >
                Cancel count
              </button>
            )}
          </div>
        )}
      </section>

      <section>
        <h2>Count items</h2>
        {session.items.length === 0 ? (
          <p>
            This count has no items because the warehouse had no active stock
            balances when the count started.
          </p>
        ) : (
          <>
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

            {selectedItem && canWrite && (
              <RecordQuantityForm
                key={selectedItem.id}
                sessionId={session.id}
                item={selectedItem}
                productLabel={productLabel(
                  productsById,
                  selectedItem.productId,
                )}
                onRecorded={(attempt) => {
                  const label = productLabel(
                    productsById,
                    selectedItem.productId,
                  );
                  onAttemptRecorded(attempt);
                  setSelectedItemId(null);
                  setFeedback(`Physical count recorded for ${label}.`);
                }}
                onCancel={() => setSelectedItemId(null)}
              />
            )}
          </>
        )}
      </section>

      <section>
        <h2>Count differences</h2>
        {differencesQuery.isPending && <p>Loading count differences...</p>}
        {differencesQuery.isError && (
          <p role="alert">
            {formatApiError(
              differencesQuery.error,
              'Failed to load count differences.',
            )}
          </p>
        )}
        {differencesQuery.isSuccess && differences.length === 0 && (
          <p>No quantities have been recorded yet.</p>
        )}
        {differencesQuery.isSuccess && differences.length > 0 && (
          <>
            <p>
              {differences.length} counted item
              {differences.length === 1 ? '' : 's'},{' '}
              {differenceVarianceCount} with a variance.
            </p>
            <table>
              <thead>
                <tr>
                  <th scope="col">Product</th>
                  <th scope="col">Snapshot</th>
                  <th scope="col">Counted</th>
                  <th scope="col">Difference</th>
                </tr>
              </thead>
              <tbody>
                {differences.map((difference) => (
                  <tr key={difference.itemId}>
                    <td>{productLabel(productsById, difference.productId)}</td>
                    <td>{difference.snapshotQuantity}</td>
                    <td>{difference.countedQuantity}</td>
                    <td>{formatSignedDecimal(difference.difference)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </>
        )}
      </section>
    </>
  );
}
