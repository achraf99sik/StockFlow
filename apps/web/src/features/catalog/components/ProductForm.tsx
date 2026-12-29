import { useForm } from '@tanstack/react-form';
import {
  NumberField,
  SelectField,
  TextAreaField,
  TextField,
} from '@shared/ui/FormFields.js';
import type {
  CatalogCategory,
  CatalogProduct,
} from '../api/catalog.queries.js';
import {
  PRODUCT_UNIT_OPTIONS,
  ProductFormSchema,
  generateSku,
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
          <TextField
            id={`${idPrefix}-sku`}
            name="sku"
            label="SKU"
            field={field}
          >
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
          </TextField>
        )}
      </form.Field>

      <form.Field name="name">
        {(field) => (
          <TextField
            id={`${idPrefix}-name`}
            name="name"
            label="Product name"
            field={field}
          />
        )}
      </form.Field>

      <form.Field name="description">
        {(field) => (
          <TextAreaField
            id={`${idPrefix}-description`}
            name="description"
            label="Description"
            field={field}
          />
        )}
      </form.Field>

      <form.Field name="categoryId">
        {(field) => {
          const hasUnknownCategory =
            field.state.value !== '' &&
            !categories.some((category) => category.id === field.state.value);

          return (
            <SelectField
              id={`${idPrefix}-category`}
              name="categoryId"
              label="Category"
              field={field}
              placeholder="No category"
              options={categories.map((category) => ({
                value: category.id,
                label: category.name,
              }))}
            >
              {hasUnknownCategory && (
                <option value={field.state.value}>Current category</option>
              )}
            </SelectField>
          );
        }}
      </form.Field>

      <form.Field name="unit">
        {(field) => (
          <SelectField
            id={`${idPrefix}-unit`}
            name="unit"
            label="Unit of measure"
            field={field}
            options={PRODUCT_UNIT_OPTIONS}
          />
        )}
      </form.Field>

      <form.Field name="reorderLevel">
        {(field) => (
          <NumberField
            id={`${idPrefix}-reorder-level`}
            name="reorderLevel"
            label="Reorder level"
            field={field}
            min="0"
          />
        )}
      </form.Field>

      <form.Field name="unitCost">
        {(field) => (
          <NumberField
            id={`${idPrefix}-unit-cost`}
            name="unitCost"
            label="Unit cost"
            field={field}
            min="0"
          />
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
