import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link, useNavigate } from '@tanstack/react-router';
import { ArrowLeft } from 'lucide-react';
import { useHasPermission } from '@auth/model/usePermission.js';
import { formatApiError } from '@shared/api/errors.js';
import { Badge } from '@shared/ui/Badge.js';
import { Button } from '@shared/ui/Button.js';
import {
  categoriesQueryOptions,
  productQueryOptions,
  useArchiveProductMutation,
  useUpdateProductMutation,
} from '../api/catalog.queries.js';
import {
  buildUpdateProductBody,
  productUnitLabel,
} from '../model/catalog.forms.js';
import { BarcodeManager } from './BarcodeManager.js';
import { ProductForm } from './ProductForm.js';

export interface CatalogProductDetailProps {
  productId: string;
}

export function CatalogProductDetail({
  productId,
}: CatalogProductDetailProps) {
  const navigate = useNavigate();
  const hasWrite = useHasPermission('catalog.write');
  const productQuery = useQuery(productQueryOptions(productId));
  const categoriesQuery = useQuery(categoriesQueryOptions());
  const updateMutation = useUpdateProductMutation();
  const archiveMutation = useArchiveProductMutation();
  const [feedback, setFeedback] = useState<string | null>(null);

  const product = productQuery.data;

  if (productQuery.isPending) {
    return (
      <section>
        <p>
          <Link to="/catalog" className="inline-flex items-center gap-1.5">
            <ArrowLeft aria-hidden="true" className="h-4 w-4" />
            Back to products
          </Link>
        </p>
        <p className="text-ink-500">Loading product...</p>
      </section>
    );
  }

  if (productQuery.isError || !product) {
    return (
      <section>
        <p>
          <Link to="/catalog" className="inline-flex items-center gap-1.5">
            <ArrowLeft aria-hidden="true" className="h-4 w-4" />
            Back to products
          </Link>
        </p>
        <p role="alert">
          {formatApiError(productQuery.error, 'Failed to load product.')}
        </p>
      </section>
    );
  }

  const categories = categoriesQuery.data ?? [];
  const categoryName = product.categoryId
    ? categories.find((category) => category.id === product.categoryId)?.name ??
      'Unknown category'
    : 'No category';
  const status = product.deletedAt
    ? 'Archived'
    : product.isActive
      ? 'Active'
      : 'Inactive';
  const archiveError = formatApiError(
    archiveMutation.error,
    'Failed to archive product.',
  );

  return (
    <>
      <section>
        <p>
          <Link to="/catalog" className="inline-flex items-center gap-1.5">
            <ArrowLeft aria-hidden="true" className="h-4 w-4" />
            Back to products
          </Link>
        </p>
        <header className="flex flex-wrap items-center justify-between gap-3">
          <h2>{product.name}</h2>
          <Badge tone="info">{status}</Badge>
        </header>
        <dl className="rounded-xl border border-ink-200 bg-ink-50/70 p-4">
          <dt>SKU</dt>
          <dd>
            <code>{product.sku}</code>
          </dd>
          <dt>Category</dt>
          <dd>{categoryName}</dd>
          <dt>Description</dt>
          <dd>{product.description || 'No description.'}</dd>
          <dt>Unit of measure</dt>
          <dd>{productUnitLabel(product.unit)}</dd>
          <dt>Reorder level</dt>
          <dd className="tabular-nums">{product.reorderLevel ?? 'Not set'}</dd>
          <dt>Unit cost</dt>
          <dd className="tabular-nums">{product.unitCost ?? 'Not set'}</dd>
          <dt>Status</dt>
          <dd>{status}</dd>
          <dt>Version</dt>
          <dd className="tabular-nums">{product.version}</dd>
        </dl>

        {feedback && <p role="status">{feedback}</p>}
        {archiveError && <p role="alert">{archiveError}</p>}

        {hasWrite && product.deletedAt === null && (
          <div className="rounded-xl border border-ink-300 bg-ink-100/60 p-4">
            <p className="mb-3 text-sm text-ink-900">
              Archiving hides this product from active catalog and stock
              workflows.
            </p>
            <Button
              type="button"
              variant="danger"
              disabled={archiveMutation.isPending}
              onClick={() => {
                setFeedback(null);
                archiveMutation.mutate(
                  { productId },
                  {
                    onSuccess: () => {
                      void navigate({ to: '/catalog' });
                    },
                  },
                );
              }}
            >
              Archive product
            </Button>
          </div>
        )}

        {categoriesQuery.isError && (
          <p role="alert">
            {formatApiError(
              categoriesQuery.error,
              'Failed to load categories.',
            )}
          </p>
        )}

        {hasWrite && (
          <section>
            <h3>Edit product</h3>
            <ProductForm
              key={`${product.id}-${product.version}`}
              idPrefix="detail-product"
              categories={categories}
              initialProduct={product}
              submitLabel="Save changes"
              isPending={updateMutation.isPending}
              serverError={formatApiError(
                updateMutation.error,
                'Failed to update product.',
              )}
              onSubmit={(values) => {
                setFeedback(null);
                updateMutation.mutate(
                  {
                    productId,
                    body: buildUpdateProductBody(values),
                  },
                  {
                    onSuccess: (updated) => {
                      setFeedback(`Product "${updated.name}" updated.`);
                    },
                  },
                );
              }}
            />
          </section>
        )}
      </section>

      <BarcodeManager productId={productId} />
    </>
  );
}
