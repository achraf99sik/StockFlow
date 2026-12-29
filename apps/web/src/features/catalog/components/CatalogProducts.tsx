import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link } from '@tanstack/react-router';
import {
  createColumnHelper,
  tableFeatures,
  useTable,
} from '@tanstack/react-table';
import { useHasPermission } from '@auth/index.js';
import { formatApiError } from '@shared/api/errors.js';
import { DataTable } from '@shared/ui/DataTable.js';
import { getPageMeta, updatePageSearch } from '@shared/lib/search.js';
import { PageSummary } from '@shared/ui/PageSummary.js';
import { Pagination } from '@shared/ui/Pagination.js';
import {
  categoriesQueryOptions,
  productsQueryOptions,
  useArchiveProductMutation,
  useCreateProductMutation,
  type CatalogCategory,
  type CatalogProduct,
} from '../api/catalog.queries.js';
import {
  buildCreateProductBody,
  productUnitLabel,
} from '../model/catalog.forms.js';
import {
  DEFAULT_PRODUCT_PAGE_SIZE,
  clearProductSearch,
  productSearchToQuery,
  type CatalogAvailability,
  type CatalogProductSearch,
} from '../model/product-search.js';
import { ImportProductsForm } from './ImportProductsForm.js';
import { ProductForm } from './ProductForm.js';

export interface CatalogProductsProps {
  search: CatalogProductSearch;
  onSearchChange: (search: CatalogProductSearch) => void;
}

const productTableFeatures = tableFeatures({});
const productColumnHelper = createColumnHelper<
  typeof productTableFeatures,
  CatalogProduct
>();
const EMPTY_PRODUCTS: CatalogProduct[] = [];
const EMPTY_CATEGORIES: CatalogCategory[] = [];

function productStatusLabel(product: {
  deletedAt: string | null;
  isActive: boolean;
}): string {
  if (product.deletedAt) return 'Archived';
  return product.isActive ? 'Active' : 'Inactive';
}

interface ProductFiltersProps {
  search: CatalogProductSearch;
  categories: readonly { id: string; name: string }[];
  hasFilters: boolean;
  onSearchChange: (search: CatalogProductSearch) => void;
}

function ProductFilters({
  search,
  categories,
  hasFilters,
  onSearchChange,
}: ProductFiltersProps) {
  const [draftQuery, setDraftQuery] = useState(search.query ?? '');
  const [draftCategoryId, setDraftCategoryId] = useState(
    search.categoryId ?? '',
  );
  const [draftAvailability, setDraftAvailability] =
    useState<CatalogAvailability>(search.availability ?? 'ACTIVE');

  return (
    <form
      role="search"
      onSubmit={(event) => {
        event.preventDefault();
        const query = draftQuery.trim();
        onSearchChange({
          ...(query ? { query } : {}),
          ...(draftCategoryId ? { categoryId: draftCategoryId } : {}),
          ...(draftAvailability !== 'ACTIVE'
            ? { availability: draftAvailability }
            : {}),
        });
      }}
    >
      <div>
        <label htmlFor="catalog-product-search">Search products</label>
        <input
          id="catalog-product-search"
          name="query"
          type="search"
          value={draftQuery}
          onChange={(event) => setDraftQuery(event.target.value)}
        />
      </div>

      <div>
        <label htmlFor="catalog-product-category">Category</label>
        <select
          id="catalog-product-category"
          name="categoryId"
          value={draftCategoryId}
          onChange={(event) => setDraftCategoryId(event.target.value)}
        >
          <option value="">All categories</option>
          {categories.map((category) => (
            <option key={category.id} value={category.id}>
              {category.name}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label htmlFor="catalog-product-availability">Availability</label>
        <select
          id="catalog-product-availability"
          name="availability"
          value={draftAvailability}
          onChange={(event) =>
            setDraftAvailability(event.target.value as CatalogAvailability)
          }
        >
          <option value="ACTIVE">Active</option>
          <option value="ARCHIVED">Archived</option>
          <option value="ALL">All</option>
        </select>
      </div>

      <button type="submit">Apply filters</button>
      {hasFilters && (
        <button
          type="button"
          onClick={() => {
            setDraftQuery('');
            setDraftCategoryId('');
            setDraftAvailability('ACTIVE');
            onSearchChange(clearProductSearch());
          }}
        >
          Clear filters
        </button>
      )}
    </form>
  );
}

export function CatalogProducts({
  search,
  onSearchChange,
}: CatalogProductsProps) {
  const hasWrite = useHasPermission('catalog.write');
  const filters = productSearchToQuery(search);
  const categoriesQuery = useQuery(categoriesQueryOptions());
  const productsQuery = useQuery(productsQueryOptions(filters));
  const createMutation = useCreateProductMutation();
  const archiveMutation = useArchiveProductMutation();
  const [createFormVersion, setCreateFormVersion] = useState(0);
  const [feedback, setFeedback] = useState<string | null>(null);

  const categories = categoriesQuery.data ?? EMPTY_CATEGORIES;
  const products = productsQuery.data?.items ?? EMPTY_PRODUCTS;
  const total = productsQuery.data?.total ?? 0;
  const { page, limit, totalPages } = getPageMeta(
    filters,
    total,
    DEFAULT_PRODUCT_PAGE_SIZE,
  );
  const hasFilters = Boolean(
    search.query || search.categoryId || search.availability,
  );

  const archiveError = formatApiError(
    archiveMutation.error,
    'Failed to archive product.',
  );

  const categoryNames = useMemo(
    () => new Map(categories.map((category) => [category.id, category.name])),
    [categories],
  );
  const archiveProduct = archiveMutation.mutate;
  const archivePending = archiveMutation.isPending;
  const columns = useMemo(
    () =>
      productColumnHelper.columns([
        productColumnHelper.display({
          id: 'sku',
          header: 'SKU',
          cell: ({ row }) => <code>{row.original.sku}</code>,
        }),
        productColumnHelper.display({
          id: 'name',
          header: 'Name',
          cell: ({ row }) => (
            <Link
              to="/catalog/products/$productId"
              params={{ productId: row.original.id }}
            >
              {row.original.name}
            </Link>
          ),
        }),
        productColumnHelper.display({
          id: 'category',
          header: 'Category',
          cell: ({ row }) => {
            const product = row.original;
            return (
              categoryNames.get(product.categoryId ?? '') ??
              (product.categoryId ? 'Unknown category' : 'No category')
            );
          },
        }),
        productColumnHelper.display({
          id: 'unit',
          header: 'Unit',
          cell: ({ row }) => productUnitLabel(row.original.unit),
        }),
        productColumnHelper.display({
          id: 'reorderLevel',
          header: 'Reorder level',
          cell: ({ row }) => row.original.reorderLevel ?? '—',
        }),
        productColumnHelper.display({
          id: 'unitCost',
          header: 'Unit cost',
          cell: ({ row }) => row.original.unitCost ?? '—',
        }),
        productColumnHelper.display({
          id: 'status',
          header: 'Status',
          cell: ({ row }) => productStatusLabel(row.original),
        }),
        productColumnHelper.display({
          id: 'barcodes',
          header: 'Barcodes',
          cell: ({ row }) => row.original.barcodes.length,
        }),
        ...(hasWrite
          ? [
              productColumnHelper.display({
                id: 'actions',
                header: 'Actions',
                cell: ({ row }) => {
                  const product = row.original;
                  if (product.deletedAt !== null) return null;
                  return (
                    <button
                      type="button"
                      aria-label={`Archive ${product.name}`}
                      disabled={archivePending}
                      onClick={() => {
                        setFeedback(null);
                        archiveProduct(
                          { productId: product.id },
                          {
                            onSuccess: () => {
                              setFeedback(
                                `Product "${product.name}" archived.`,
                              );
                            },
                          },
                        );
                      }}
                    >
                      Archive
                    </button>
                  );
                },
              }),
            ]
          : []),
      ]),
    [archivePending, archiveProduct, categoryNames, hasWrite, setFeedback],
  );
  const table = useTable({
    features: productTableFeatures,
    columns,
    data: products,
  });

  const goToPage = (nextPage: number) => {
    onSearchChange(updatePageSearch(search, nextPage));
  };

  return (
    <>
      <section>
        <h2>Products</h2>
        {feedback && <p role="status">{feedback}</p>}

        <ProductFilters
          key={`${search.query ?? ''}|${search.categoryId ?? ''}|${
            search.availability ?? ''
          }`}
          search={search}
          categories={categories}
          hasFilters={hasFilters}
          onSearchChange={onSearchChange}
        />

        {categoriesQuery.isError && (
          <p role="alert">
            {formatApiError(
              categoriesQuery.error,
              'Failed to load categories.',
            )}
          </p>
        )}
        {productsQuery.isPending && <p>Loading products...</p>}
        {productsQuery.isError && (
          <p role="alert">
            {formatApiError(productsQuery.error, 'Failed to load products.')}
          </p>
        )}
        {productsQuery.isSuccess && products.length === 0 && (
          <p>No products found.</p>
        )}
        {productsQuery.isSuccess && products.length > 0 && (
          <>
            <PageSummary
              page={page}
              limit={limit}
              total={total}
              noun="products"
            />
            <DataTable table={table} />

            <Pagination
              ariaLabel="Product pages"
              page={page}
              totalPages={totalPages}
              onPageChange={goToPage}
            />
          </>
        )}
        {archiveError && <p role="alert">{archiveError}</p>}
      </section>

      {hasWrite && (
        <>
          <section>
            <h2>Add product</h2>
            <ProductForm
              key={createFormVersion}
              idPrefix="create-product"
              categories={categories}
              submitLabel="Create product"
              pendingLabel="Creating..."
              isPending={createMutation.isPending}
              serverError={formatApiError(
                createMutation.error,
                'Failed to create product.',
              )}
              onSubmit={(values) => {
                setFeedback(null);
                createMutation.mutate(buildCreateProductBody(values), {
                  onSuccess: (product) => {
                    setFeedback(`Product "${product.name}" created.`);
                    setCreateFormVersion((version) => version + 1);
                  },
                });
              }}
            />
          </section>

          <ImportProductsForm />
        </>
      )}
    </>
  );
}
