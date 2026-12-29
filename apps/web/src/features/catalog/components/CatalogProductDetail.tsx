import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link, useNavigate } from '@tanstack/react-router';
import { useHasPermission } from '@auth/index.js';
import { formatApiError } from '@shared/api/errors.js';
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
          <Link to="/catalog">Back to products</Link>
        </p>
        <p>Loading product...</p>
      </section>
    );
  }

  if (productQuery.isError || !product) {
    return (
      <section>
        <p>
          <Link to="/catalog">Back to products</Link>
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
          <Link to="/catalog">Back to products</Link>
        </p>
        <h2>{product.name}</h2>
        <dl>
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
          <dd>{product.reorderLevel ?? 'Not set'}</dd>
          <dt>Unit cost</dt>
          <dd>{product.unitCost ?? 'Not set'}</dd>
          <dt>Status</dt>
          <dd>{status}</dd>
          <dt>Version</dt>
          <dd>{product.version}</dd>
        </dl>

        {feedback && <p role="status">{feedback}</p>}
        {archiveError && <p role="alert">{archiveError}</p>}

        {hasWrite && product.deletedAt === null && (
          <div>
            <button
              type="button"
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
            </button>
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
