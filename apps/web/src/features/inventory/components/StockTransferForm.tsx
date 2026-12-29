import { useState } from 'react';
import { useForm } from '@tanstack/react-form';
import { formatFieldError } from '@catalog/model/catalog.forms.js';
import { formatApiError } from '@shared/api/errors.js';
import { useTransferStockMutation } from '../api/inventory.queries.js';
import {
  TransferStockFormSchema,
  buildTransferStockBody,
  createIdempotencyKey,
  type TransferStockFormValues,
} from '../model/inventory.forms.js';
import { useStockReferenceData } from '../model/useStockReferenceData.js';
import { ProductSelect, WarehouseSelect } from './StockReferenceSelects.js';

export function StockTransferForm() {
  const transferMutation = useTransferStockMutation();
  const { products, warehouses, productsQuery, warehousesQuery } =
    useStockReferenceData();
  const [feedback, setFeedback] = useState<string | null>(null);

  const form = useForm({
    defaultValues: {
      productId: '',
      sourceWarehouseId: '',
      destinationWarehouseId: '',
      quantity: '',
      reference: '',
      notes: '',
      occurredAt: '',
    },
    validators: { onSubmit: TransferStockFormSchema },
    onSubmit: ({ value }) => {
      const values: TransferStockFormValues = TransferStockFormSchema.parse(value);
      setFeedback(null);
      transferMutation.mutate(
        buildTransferStockBody(values, createIdempotencyKey()),
        {
          onSuccess: () => {
            setFeedback('Stock transfer recorded.');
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
    transferMutation.error,
    'Failed to record stock transfer.',
  );

  return (
    <section>
      <h2>Transfer stock</h2>
      <p>Move stock from one warehouse to another.</p>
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
                id="stock-transfer-product"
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

        <form.Field name="sourceWarehouseId">
          {(field) => (
            <div>
              <WarehouseSelect
                id="stock-transfer-source"
                name="sourceWarehouseId"
                label="Source warehouse"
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

        <form.Field name="destinationWarehouseId">
          {(field) => (
            <div>
              <WarehouseSelect
                id="stock-transfer-destination"
                name="destinationWarehouseId"
                label="Destination warehouse"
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
              <label htmlFor="stock-transfer-quantity">Quantity</label>
              <input
                id="stock-transfer-quantity"
                name="quantity"
                type="number"
                min="0.001"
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

        <form.Field name="reference">
          {(field) => (
            <div>
              <label htmlFor="stock-transfer-reference">Reference</label>
              <input
                id="stock-transfer-reference"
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
              <label htmlFor="stock-transfer-notes">Notes</label>
              <textarea
                id="stock-transfer-notes"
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
              <label htmlFor="stock-transfer-occurred-at">Occurred at</label>
              <input
                id="stock-transfer-occurred-at"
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

        <button type="submit" disabled={transferMutation.isPending}>
          {transferMutation.isPending
            ? 'Transferring...'
            : 'Transfer stock'}
        </button>
      </form>
    </section>
  );
}
