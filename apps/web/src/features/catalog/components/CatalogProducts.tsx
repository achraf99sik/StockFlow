import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link } from '@tanstack/react-router';
import {
  createColumnHelper,
  tableFeatures,
  useTable,
} from '@tanstack/react-table';
import { useHasPermission } from '@auth/model/usePermission.js';
import { formatApiError } from '@shared/api/errors.js';
import { Badge } from '@shared/ui/Badge.js';
import { Button } from '@shared/ui/Button.js';
import { SectionHeader } from '@shared/ui/SectionHeader.js';
import { DataTable } from '@shared/ui/DataTable.js';
import {
  FilterActions,
  FilterInput,
  FilterSelect,
} from '@shared/ui/Filters.js';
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
      <FilterInput
        id="catalog-product-search"
        name="query"
        label="Search products"
        type="search"
        value={draftQuery}
        onChange={setDraftQuery}
      />

      <FilterSelect
        id="catalog-product-category"
        name="categoryId"
        label="Category"
        value={draftCategoryId}
        onChange={setDraftCategoryId}
        placeholder="All categories"
        options={categories.map((category) => ({
          value: category.id,
          label: category.name,
        }))}
      />

      <FilterSelect
        id="catalog-product-availability"
        name="availability"
        label="Availability"
        value={draftAvailability}
        onChange={(value) =>
          setDraftAvailability(value as CatalogAvailability)
        }
        options={[
          { value: 'ACTIVE', label: 'Active' },
          { value: 'ARCHIVED', label: 'Archived' },
          { value: 'ALL', label: 'All' },
        ]}
      />

      <FilterActions
        hasFilters={hasFilters}
        onClear={() => {
          setDraftQuery('');
          setDraftCategoryId('');
          setDraftAvailability('ACTIVE');
          onSearchChange(clearProductSearch());
        }}
      />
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
          cell: ({ row }) => {
            const status = productStatusLabel(row.original);
            return (
              <Badge
                tone={
                  status === 'Active'
                    ? 'success'
                    : status === 'Inactive'
                      ? 'warning'
                      : 'neutral'
                }
              >
                {status}
              </Badge>
            );
          },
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
                    <Button
                      type="button"
                      variant="danger"
                      size="sm"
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
                    </Button>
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
        <SectionHeader
          title="Products"
          description="Search and maintain the product catalog used across stock operations."
        />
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
        {productsQuery.isPending && (
          <p className="text-ink-500">Loading products...</p>
        )}
        {productsQuery.isError && (
          <p role="alert">
            {formatApiError(productsQuery.error, 'Failed to load products.')}
          </p>
        )}
        {productsQuery.isSuccess && products.length === 0 && (
          <p className="rounded-xl border border-dashed border-ink-300 bg-ink-50 px-4 py-8 text-center text-ink-500">
            No products found.
          </p>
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

      {hasWrite && !productsQuery.isPending && (
        <>
          <section>
            <header className="space-y-1">
              <h2>Add product</h2>
              <p>Create a catalog item with its SKU, unit, and stock thresholds.</p>
            </header>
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
