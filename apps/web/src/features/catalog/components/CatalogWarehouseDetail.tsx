import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link, useNavigate } from '@tanstack/react-router';
import { ArrowLeft } from 'lucide-react';
import { useHasPermission } from '@auth/index.js';
import { formatApiError } from '@shared/api/errors.js';
import { Badge } from '@shared/ui/Badge.js';
import { Button } from '@shared/ui/Button.js';
import { TableHeader } from '@shared/ui/TableHeader.js';
import { formatDateTime } from '@shared/lib/format.js';
import {
  useArchiveWarehouseMutation,
  useUpdateWarehouseMutation,
  warehouseQueryOptions,
  warehouseStockQueryOptions,
} from '../api/catalog.queries.js';
import {
  buildUpdateWarehouseBody,
  productUnitLabel,
} from '../model/catalog.forms.js';
import { WarehouseForm } from './WarehouseForm.js';

export interface CatalogWarehouseDetailProps {
  warehouseId: string;
}

export function CatalogWarehouseDetail({
  warehouseId,
}: CatalogWarehouseDetailProps) {
  const navigate = useNavigate();
  const hasWrite = useHasPermission('catalog.write');
  const warehouseQuery = useQuery(warehouseQueryOptions(warehouseId));
  const stockQuery = useQuery({
    ...warehouseStockQueryOptions(warehouseId),
    enabled: warehouseQuery.isSuccess,
  });
  const updateMutation = useUpdateWarehouseMutation();
  const archiveMutation = useArchiveWarehouseMutation();
  const [feedback, setFeedback] = useState<string | null>(null);

  const warehouse = warehouseQuery.data;

  if (warehouseQuery.isPending) {
    return (
      <section>
        <p>
          <Link
            to="/catalog/warehouses"
            className="inline-flex items-center gap-1.5"
          >
            <ArrowLeft aria-hidden="true" className="h-4 w-4" />
            Back to warehouses
          </Link>
        </p>
        <p className="text-slate-500">Loading warehouse...</p>
      </section>
    );
  }

  if (warehouseQuery.isError || !warehouse) {
    return (
      <section>
        <p>
          <Link
            to="/catalog/warehouses"
            className="inline-flex items-center gap-1.5"
          >
            <ArrowLeft aria-hidden="true" className="h-4 w-4" />
            Back to warehouses
          </Link>
        </p>
        <p role="alert">
          {formatApiError(warehouseQuery.error, 'Failed to load warehouse.')}
        </p>
      </section>
    );
  }

  const archiveError = formatApiError(
    archiveMutation.error,
    'Failed to archive warehouse.',
  );

  return (
    <>
      <section>
        <p>
          <Link
            to="/catalog/warehouses"
            className="inline-flex items-center gap-1.5"
          >
            <ArrowLeft aria-hidden="true" className="h-4 w-4" />
            Back to warehouses
          </Link>
        </p>
        <header className="flex flex-wrap items-center justify-between gap-3">
          <h2>{warehouse.name}</h2>
          <Badge
            tone={
              warehouse.isActive && !warehouse.deletedAt ? 'success' : 'neutral'
            }
          >
            {warehouse.isActive && !warehouse.deletedAt ? 'Active' : 'Archived'}
          </Badge>
        </header>
        <dl className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
          <dt>Code</dt>
          <dd>
            <code>{warehouse.code}</code>
          </dd>
          <dt>Description</dt>
          <dd>{warehouse.description || 'No description.'}</dd>
          <dt>Status</dt>
          <dd>
            {warehouse.isActive && !warehouse.deletedAt ? 'Active' : 'Archived'}
          </dd>
        </dl>

        {feedback && <p role="status">{feedback}</p>}
        {archiveError && <p role="alert">{archiveError}</p>}

        {hasWrite && (
          <div className="rounded-xl border border-rose-200 bg-rose-50/60 p-4">
            <p className="mb-3 text-sm text-rose-800">
              Archiving prevents new stock movements from targeting this
              warehouse.
            </p>
            <Button
              type="button"
              variant="danger"
              disabled={archiveMutation.isPending}
              onClick={() => {
                setFeedback(null);
                archiveMutation.mutate(
                  { warehouseId },
                  {
                    onSuccess: () => {
                      void navigate({ to: '/catalog/warehouses' });
                    },
                  },
                );
              }}
            >
              Archive warehouse
            </Button>
          </div>
        )}

        {hasWrite && (
          <section>
            <h3>Edit warehouse</h3>
            <WarehouseForm
              key={`${warehouse.id}-${warehouse.updatedAt}`}
              idPrefix="detail-warehouse"
              initialValues={{
                code: warehouse.code,
                name: warehouse.name,
                description: warehouse.description ?? '',
              }}
              submitLabel="Save changes"
              isPending={updateMutation.isPending}
              serverError={formatApiError(
                updateMutation.error,
                'Failed to update warehouse.',
              )}
              onSubmit={(values) => {
                setFeedback(null);
                updateMutation.mutate(
                  {
                    warehouseId,
                    body: buildUpdateWarehouseBody(values),
                  },
                  {
                    onSuccess: (updated) => {
                      setFeedback(`Warehouse "${updated.name}" updated.`);
                    },
                  },
                );
              }}
            />
          </section>
        )}
      </section>

      <section>
        <h2>Warehouse stock</h2>
        {stockQuery.isPending && warehouseQuery.isSuccess && (
          <p className="text-slate-500">Loading warehouse stock...</p>
        )}
        {stockQuery.isError && (
          <p role="alert">
            {formatApiError(
              stockQuery.error,
              'Failed to load warehouse stock.',
            )}
          </p>
        )}
        {stockQuery.data && stockQuery.data.length === 0 && (
          <p className="rounded-xl border border-dashed border-slate-300 bg-slate-50 px-4 py-8 text-center text-slate-500">
            No stock is currently recorded in this warehouse.
          </p>
        )}
        {stockQuery.data && stockQuery.data.length > 0 && (
          <div className="data-table-wrap">
            <table>
              <TableHeader
                columns={['Product', 'SKU', 'Quantity', 'Unit', 'Updated']}
              />
              <tbody>
                {stockQuery.data.map((stock) => (
                  <tr key={stock.id}>
                    <td>
                      <Link
                        to="/catalog/products/$productId"
                        params={{ productId: stock.productId }}
                      >
                        {stock.productName}
                      </Link>
                    </td>
                    <td>
                      <code>{stock.productSku}</code>
                    </td>
                    <td className="tabular-nums">{stock.quantity}</td>
                    <td>{productUnitLabel(stock.productUnit)}</td>
                    <td>
                      <time dateTime={stock.updatedAt}>
                        {formatDateTime(stock.updatedAt)}
                      </time>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </>
  );
}
