import { useState } from 'react';
import { useForm } from '@tanstack/react-form';
import { formatFieldError } from '@catalog/model/catalog.forms.js';
import { formatApiError } from '@shared/api/errors.js';
import { useAdjustStockMutation } from '../api/inventory.queries.js';
import {
  ADJUSTMENT_REASON_OPTIONS,
  AdjustStockFormSchema,
  buildAdjustStockBody,
  createIdempotencyKey,
  type AdjustStockFormValues,
} from '../model/inventory.forms.js';
import { useStockReferenceData } from '../model/useStockReferenceData.js';
import { ProductSelect, WarehouseSelect } from './StockReferenceSelects.js';

export function StockAdjustmentForm() {
  const adjustMutation = useAdjustStockMutation();
  const { products, warehouses, productsQuery, warehousesQuery } =
    useStockReferenceData();
  const [feedback, setFeedback] = useState<string | null>(null);

  const form = useForm({
    defaultValues: {
      productId: '',
      warehouseId: '',
      quantity: '',
      reasonCode: 'CORRECTION' as AdjustStockFormValues['reasonCode'],
      reference: '',
      notes: '',
      occurredAt: '',
    },
    validators: { onSubmit: AdjustStockFormSchema },
    onSubmit: ({ value }) => {
      const values: AdjustStockFormValues = AdjustStockFormSchema.parse(value);
      setFeedback(null);
      adjustMutation.mutate(
        buildAdjustStockBody(values, createIdempotencyKey()),
        {
          onSuccess: () => {
            setFeedback('Stock adjustment recorded.');
            form.reset();
          },
        },
      );
    },
  });

  const referenceError =
    productsQuery.isError || warehousesQuery.isError
      ? formatApiError(
          productsQuery.error ?? warehousesQuery.error,
          'Failed to load products and warehouses.',
        )
      : null;
  const serverError = formatApiError(
    adjustMutation.error,
    'Failed to record stock adjustment.',
  );

  return (
    <section>
      <h2>Adjust stock</h2>
      <p>
        Correct stock quantities with a reason. Use a positive quantity to
        increase stock or a negative quantity to decrease it.
      </p>
      {feedback && <p role="status">{feedback}</p>}
      <form
        noValidate
        onSubmit={(event) => {
          event.preventDefault();
          void form.handleSubmit();
        }}
      >
        {(productsQuery.isPending || warehousesQuery.isPending) && (
          <p>Loading products and warehouses...</p>
        )}
        {referenceError && <p role="alert">{referenceError}</p>}

        <form.Field name="productId">
          {(field) => (
            <div>
              <ProductSelect
                id="stock-adjustment-product"
                name="productId"
                value={field.state.value}
                products={products}
                onBlur={field.handleBlur}
                onChange={(value) => field.handleChange(value)}
              />
              {field.state.meta.errors.length > 0 && (
                <p role="alert">
                  {field.state.meta.errors.map(formatFieldError).join(', ')}
                </p>
              )}
            </div>
          )}
        </form.Field>

        <form.Field name="warehouseId">
          {(field) => (
            <div>
              <WarehouseSelect
                id="stock-adjustment-warehouse"
                name="warehouseId"
                value={field.state.value}
                warehouses={warehouses}
                onBlur={field.handleBlur}
                onChange={(value) => field.handleChange(value)}
              />
              {field.state.meta.errors.length > 0 && (
                <p role="alert">
                  {field.state.meta.errors.map(formatFieldError).join(', ')}
                </p>
              )}
            </div>
          )}
        </form.Field>

        <form.Field name="quantity">
          {(field) => (
            <div>
              <label htmlFor="stock-adjustment-quantity">Quantity change</label>
              <input
                id="stock-adjustment-quantity"
                name="quantity"
                type="number"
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

        <form.Field name="reasonCode">
          {(field) => (
            <div>
              <label htmlFor="stock-adjustment-reason">Reason</label>
              <select
                id="stock-adjustment-reason"
                name="reasonCode"
                value={field.state.value}
                onBlur={field.handleBlur}
                onChange={(event) =>
                  field.handleChange(
                    event.target.value as AdjustStockFormValues['reasonCode'],
                  )
                }
              >
                {ADJUSTMENT_REASON_OPTIONS.map((option) => (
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

        <form.Field name="reference">
          {(field) => (
            <div>
              <label htmlFor="stock-adjustment-reference">Reference</label>
              <input
                id="stock-adjustment-reference"
                name="reference"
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

        <form.Field name="notes">
          {(field) => (
            <div>
              <label htmlFor="stock-adjustment-notes">Notes</label>
              <textarea
                id="stock-adjustment-notes"
                name="notes"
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

        <form.Field name="occurredAt">
          {(field) => (
            <div>
              <label htmlFor="stock-adjustment-occurred-at">Occurred at</label>
              <input
                id="stock-adjustment-occurred-at"
                name="occurredAt"
                type="datetime-local"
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

        {serverError && <p role="alert">{serverError}</p>}

        <button type="submit" disabled={adjustMutation.isPending}>
          {adjustMutation.isPending
            ? 'Adjusting...'
            : 'Record adjustment'}
        </button>
      </form>
    </section>
  );
}
