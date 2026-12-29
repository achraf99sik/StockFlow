import { useState } from 'react';
import { useForm } from '@tanstack/react-form';
import { formatFieldError } from '@catalog/model/catalog.forms.js';
import { formatApiError } from '@shared/api/errors.js';
import {
  useRecordIssueMutation,
  useRecordReceiptMutation,
} from '../api/inventory.queries.js';
import {
  StockReceiptIssueFormSchema,
  buildRecordIssueBody,
  buildRecordReceiptBody,
  createIdempotencyKey,
  type StockReceiptIssueFormValues,
} from '../model/inventory.forms.js';
import { useStockReferenceData } from '../model/useStockReferenceData.js';
import { ProductSelect, WarehouseSelect } from './StockReferenceSelects.js';

interface SingleLocationMovementFormProps {
  idPrefix: string;
  submitLabel: string;
  pendingLabel: string;
  isPending: boolean;
  serverError?: string | null;
  referenceLoading: boolean;
  referenceError?: string | null;
  products: ReturnType<typeof useStockReferenceData>['products'];
  warehouses: ReturnType<typeof useStockReferenceData>['warehouses'];
  onSubmit: (values: StockReceiptIssueFormValues) => void;
}

function SingleLocationMovementForm({
  idPrefix,
  submitLabel,
  pendingLabel,
  isPending,
  serverError,
  referenceLoading,
  referenceError,
  products,
  warehouses,
  onSubmit,
}: SingleLocationMovementFormProps) {
  const form = useForm({
    defaultValues: {
      productId: '',
      warehouseId: '',
      quantity: '',
      reference: '',
      notes: '',
      occurredAt: '',
    },
    validators: { onSubmit: StockReceiptIssueFormSchema },
    onSubmit: ({ value }) => {
      onSubmit(StockReceiptIssueFormSchema.parse(value));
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
      {referenceLoading && <p>Loading products and warehouses...</p>}
      {referenceError && <p role="alert">{referenceError}</p>}

      <form.Field name="productId">
        {(field) => (
          <div>
            <ProductSelect
              id={`${idPrefix}-product`}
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
              id={`${idPrefix}-warehouse`}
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
            <label htmlFor={`${idPrefix}-quantity`}>Quantity</label>
            <input
              id={`${idPrefix}-quantity`}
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
            <label htmlFor={`${idPrefix}-reference`}>Reference</label>
            <input
              id={`${idPrefix}-reference`}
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
            <label htmlFor={`${idPrefix}-notes`}>Notes</label>
            <textarea
              id={`${idPrefix}-notes`}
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
            <label htmlFor={`${idPrefix}-occurred-at`}>Occurred at</label>
            <input
              id={`${idPrefix}-occurred-at`}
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

      <button type="submit" disabled={isPending}>
        {isPending ? pendingLabel : submitLabel}
      </button>
    </form>
  );
}

export function StockReceiptForm() {
  const receiptMutation = useRecordReceiptMutation();
  const { products, warehouses, productsQuery, warehousesQuery } =
    useStockReferenceData();
  const [formVersion, setFormVersion] = useState(0);
  const [feedback, setFeedback] = useState<string | null>(null);

  const referenceError = productsQuery.isError || warehousesQuery.isError
    ? formatApiError(
        productsQuery.error ?? warehousesQuery.error,
        'Failed to load products and warehouses.',
      )
    : null;

  return (
    <section>
      <h2>Record receipt</h2>
      <p>Increase warehouse stock when incoming goods are received.</p>
      {feedback && <p role="status">{feedback}</p>}
      <SingleLocationMovementForm
        key={`receipt-${formVersion}`}
        idPrefix="stock-receipt"
        submitLabel="Record receipt"
        pendingLabel="Recording..."
        isPending={receiptMutation.isPending}
        serverError={formatApiError(
          receiptMutation.error,
          'Failed to record receipt.',
        )}
        referenceLoading={productsQuery.isPending || warehousesQuery.isPending}
        referenceError={referenceError}
        products={products}
        warehouses={warehouses}
        onSubmit={(values) => {
          setFeedback(null);
          receiptMutation.mutate(
            buildRecordReceiptBody(values, createIdempotencyKey()),
            {
              onSuccess: () => {
                setFeedback('Receipt recorded.');
                setFormVersion((version) => version + 1);
              },
            },
          );
        }}
      />
    </section>
  );
}

export function StockIssueForm() {
  const issueMutation = useRecordIssueMutation();
  const { products, warehouses, productsQuery, warehousesQuery } =
    useStockReferenceData();
  const [formVersion, setFormVersion] = useState(0);
  const [feedback, setFeedback] = useState<string | null>(null);

  const referenceError = productsQuery.isError || warehousesQuery.isError
    ? formatApiError(
        productsQuery.error ?? warehousesQuery.error,
        'Failed to load products and warehouses.',
      )
    : null;

  return (
    <section>
      <h2>Record issue</h2>
      <p>Decrease warehouse stock when goods leave a warehouse.</p>
      {feedback && <p role="status">{feedback}</p>}
      <SingleLocationMovementForm
        key={`issue-${formVersion}`}
        idPrefix="stock-issue"
        submitLabel="Record issue"
        pendingLabel="Recording..."
        isPending={issueMutation.isPending}
        serverError={formatApiError(
          issueMutation.error,
          'Failed to record issue.',
        )}
        referenceLoading={productsQuery.isPending || warehousesQuery.isPending}
        referenceError={referenceError}
        products={products}
        warehouses={warehouses}
        onSubmit={(values) => {
          setFeedback(null);
          issueMutation.mutate(
            buildRecordIssueBody(values, createIdempotencyKey()),
            {
              onSuccess: () => {
                setFeedback('Issue recorded.');
                setFormVersion((version) => version + 1);
              },
            },
          );
        }}
      />
    </section>
  );
}
