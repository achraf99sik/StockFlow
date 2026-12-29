import { useForm } from '@tanstack/react-form';
import type { CatalogCategory, CatalogProduct } from '../api/catalog.queries.js';
import {
  PRODUCT_UNIT_OPTIONS,
  ProductFormSchema,
  formatFieldError,
  generateSku,
  type ProductFormUnit,
  type ProductFormValues,
} from '../model/catalog.forms.js';

export interface ProductFormProps {
  idPrefix: string;
  categories: readonly CatalogCategory[];
  initialProduct?: CatalogProduct;
  submitLabel: string;
  pendingLabel?: string;
  isPending: boolean;
  serverError?: string | null;
  onSubmit: (values: ProductFormValues) => void;
}

function initialValuesFor(
  product: CatalogProduct | undefined,
): ProductFormValues {
  if (!product) {
    return {
      categoryId: '',
      sku: '',
      name: '',
      description: '',
      unit: 'PIECE',
      reorderLevel: '',
      unitCost: '',
      isActive: true,
    };
  }

  return {
    categoryId: product.categoryId ?? '',
    sku: product.sku,
    name: product.name,
    description: product.description ?? '',
    unit: product.unit,
    reorderLevel: product.reorderLevel ?? '',
    unitCost: product.unitCost ?? '',
    isActive: product.isActive,
  };
}

export function ProductForm({
  idPrefix,
  categories,
  initialProduct,
  submitLabel,
  pendingLabel = 'Saving...',
  isPending,
  serverError,
  onSubmit,
}: ProductFormProps) {
  const form = useForm({
    defaultValues: initialValuesFor(initialProduct),
    validators: { onSubmit: ProductFormSchema },
    onSubmit: ({ value }) => {
      onSubmit(ProductFormSchema.parse(value));
    },
  });

  return (
    <form
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        void form.handleSubmit();
      }}
    >
      <form.Field name="sku">
        {(field) => (
          <div>
            <label htmlFor={`${idPrefix}-sku`}>SKU</label>
            <input
              id={`${idPrefix}-sku`}
              name="sku"
              type="text"
              value={field.state.value}
              onBlur={field.handleBlur}
              onChange={(event) => field.handleChange(event.target.value)}
            />
            <button
              type="button"
              onClick={() => {
                const productName = form.getFieldValue('name');
                field.handleChange(generateSku(productName));
                field.handleBlur();
              }}
            >
              Generate SKU
            </button>
            {field.state.meta.errors.length > 0 && (
              <p role="alert">
                {field.state.meta.errors.map(formatFieldError).join(', ')}
              </p>
            )}
          </div>
        )}
      </form.Field>

      <form.Field name="name">
        {(field) => (
          <div>
            <label htmlFor={`${idPrefix}-name`}>Product name</label>
            <input
              id={`${idPrefix}-name`}
              name="name"
              type="text"
              value={field.state.value}
              onBlur={field.handleBlur}
              onChange={(event) => field.handleChange(event.target.value)}
            />
            {field.state.meta.errors.length > 0 && (
              <p role="alert">
                {field.state.meta.errors.map(formatFieldError).join(', ')}
              </p>
            )}
          </div>
        )}
      </form.Field>

      <form.Field name="description">
        {(field) => (
          <div>
            <label htmlFor={`${idPrefix}-description`}>Description</label>
            <textarea
              id={`${idPrefix}-description`}
              name="description"
              rows={3}
              value={field.state.value}
              onBlur={field.handleBlur}
              onChange={(event) => field.handleChange(event.target.value)}
            />
            {field.state.meta.errors.length > 0 && (
              <p role="alert">
                {field.state.meta.errors.map(formatFieldError).join(', ')}
              </p>
            )}
          </div>
        )}
      </form.Field>

      <form.Field name="categoryId">
        {(field) => {
          const hasUnknownCategory =
            field.state.value !== '' &&
            !categories.some((category) => category.id === field.state.value);

          return (
            <div>
              <label htmlFor={`${idPrefix}-category`}>Category</label>
              <select
                id={`${idPrefix}-category`}
                name="categoryId"
                value={field.state.value}
                onBlur={field.handleBlur}
                onChange={(event) => field.handleChange(event.target.value)}
              >
                <option value="">No category</option>
                {hasUnknownCategory && (
                  <option value={field.state.value}>
                    Current category
                  </option>
                )}
                {categories.map((category) => (
                  <option key={category.id} value={category.id}>
                    {category.name}
                  </option>
                ))}
              </select>
              {field.state.meta.errors.length > 0 && (
                <p role="alert">
                  {field.state.meta.errors.map(formatFieldError).join(', ')}
                </p>
              )}
            </div>
          );
        }}
      </form.Field>

      <form.Field name="unit">
        {(field) => (
          <div>
            <label htmlFor={`${idPrefix}-unit`}>Unit of measure</label>
            <select
              id={`${idPrefix}-unit`}
              name="unit"
              value={field.state.value}
              onBlur={field.handleBlur}
              onChange={(event) =>
                field.handleChange(event.target.value as ProductFormUnit)
              }
            >
              {PRODUCT_UNIT_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
            {field.state.meta.errors.length > 0 && (
              <p role="alert">
                {field.state.meta.errors.map(formatFieldError).join(', ')}
              </p>
            )}
          </div>
        )}
      </form.Field>

      <form.Field name="reorderLevel">
        {(field) => (
          <div>
            <label htmlFor={`${idPrefix}-reorder-level`}>Reorder level</label>
            <input
              id={`${idPrefix}-reorder-level`}
              name="reorderLevel"
              type="number"
              min="0"
              step="0.001"
              inputMode="decimal"
              value={field.state.value}
              onBlur={field.handleBlur}
              onChange={(event) => field.handleChange(event.target.value)}
            />
            {field.state.meta.errors.length > 0 && (
              <p role="alert">
                {field.state.meta.errors.map(formatFieldError).join(', ')}
              </p>
            )}
          </div>
        )}
      </form.Field>

      <form.Field name="unitCost">
        {(field) => (
          <div>
            <label htmlFor={`${idPrefix}-unit-cost`}>Unit cost</label>
            <input
              id={`${idPrefix}-unit-cost`}
              name="unitCost"
              type="number"
              min="0"
              step="0.001"
              inputMode="decimal"
              value={field.state.value}
              onBlur={field.handleBlur}
              onChange={(event) => field.handleChange(event.target.value)}
            />
            {field.state.meta.errors.length > 0 && (
              <p role="alert">
                {field.state.meta.errors.map(formatFieldError).join(', ')}
              </p>
            )}
          </div>
        )}
      </form.Field>

      <form.Field name="isActive">
        {(field) => (
          <div>
            <input
              id={`${idPrefix}-active`}
              name="isActive"
              type="checkbox"
              checked={field.state.value}
              onBlur={field.handleBlur}
              onChange={(event) => field.handleChange(event.target.checked)}
            />
            <label htmlFor={`${idPrefix}-active`}>Active product</label>
          </div>
        )}
      </form.Field>

      {serverError && <p role="alert">{serverError}</p>}

      <button type="submit" disabled={isPending}>
        {isPending ? pendingLabel : submitLabel}
      </button>
    </form>
  );
}
