import { useState } from 'react';
import { useForm } from '@tanstack/react-form';
import { formatApiError } from '@shared/api/errors.js';
import { Button } from '@shared/ui/Button.js';
import {
  NumberField,
  TextAreaField,
  TextField,
} from '@shared/ui/FormFields.js';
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
      className="grid gap-5 sm:grid-cols-2"
      onSubmit={(event) => {
        event.preventDefault();
        void form.handleSubmit();
      }}
    >
      {referenceLoading && (
        <p className="text-slate-500 sm:col-span-2">
          Loading products and warehouses...
        </p>
      )}
      {referenceError && (
        <p role="alert" className="sm:col-span-2">
          {referenceError}
        </p>
      )}

      <form.Field name="productId">
        {(field) => (
          <ProductSelect
            id={`${idPrefix}-product`}
            name="productId"
            field={field}
            products={products}
          />
        )}
      </form.Field>

      <form.Field name="warehouseId">
        {(field) => (
          <WarehouseSelect
            id={`${idPrefix}-warehouse`}
            name="warehouseId"
            field={field}
            warehouses={warehouses}
          />
        )}
      </form.Field>

      <form.Field name="quantity">
        {(field) => (
          <NumberField
            id={`${idPrefix}-quantity`}
            name="quantity"
            label="Quantity"
            field={field}
            min="0.001"
          />
        )}
      </form.Field>

      <form.Field name="reference">
        {(field) => (
          <TextField
            id={`${idPrefix}-reference`}
            name="reference"
            label="Reference"
            field={field}
          />
        )}
      </form.Field>

      <form.Field name="notes">
        {(field) => (
          <TextAreaField
            id={`${idPrefix}-notes`}
            name="notes"
            label="Notes"
            field={field}
          />
        )}
      </form.Field>

      <form.Field name="occurredAt">
        {(field) => (
          <TextField
            id={`${idPrefix}-occurred-at`}
            name="occurredAt"
            label="Occurred at"
            field={field}
            type="datetime-local"
          />
        )}
      </form.Field>

      {serverError && (
        <p role="alert" className="sm:col-span-2">
          {serverError}
        </p>
      )}

      <div className="sm:col-span-2">
        <Button type="submit" variant="primary" disabled={isPending}>
          {isPending ? pendingLabel : submitLabel}
        </Button>
      </div>
    </form>
  );
}

interface SingleLocationMovementSectionProps extends Omit<
  SingleLocationMovementFormProps,
  'referenceLoading'
> {
  title: string;
  description: string;
  feedback: string | null;
  formVersion: number;
  referenceLoading: boolean;
}

function SingleLocationMovementSection({
  title,
  description,
  feedback,
  formVersion,
  ...formProps
}: SingleLocationMovementSectionProps) {
  return (
    <section>
      <header className="space-y-1">
        <h2>{title}</h2>
        <p>{description}</p>
      </header>
      {feedback && <p role="status">{feedback}</p>}
      <SingleLocationMovementForm
        key={`${formProps.idPrefix}-${formVersion}`}
        {...formProps}
      />
    </section>
  );
}

function useSingleLocationReferenceState() {
  const { products, warehouses, productsQuery, warehousesQuery } =
    useStockReferenceData();
  const [formVersion, setFormVersion] = useState(0);
  const [feedback, setFeedback] = useState<string | null>(null);

  const referenceError =
    productsQuery.isError || warehousesQuery.isError
      ? formatApiError(
          productsQuery.error ?? warehousesQuery.error,
          'Failed to load products and warehouses.',
        )
      : null;

  return {
    products,
    warehouses,
    formVersion,
    feedback,
    setFeedback,
    incrementFormVersion: () => setFormVersion((version) => version + 1),
    referenceLoading: productsQuery.isPending || warehousesQuery.isPending,
    referenceError,
  };
}

export function StockReceiptForm() {
  const receiptMutation = useRecordReceiptMutation();
  const {
    products,
    warehouses,
    formVersion,
    feedback,
    setFeedback,
    incrementFormVersion,
    referenceLoading,
    referenceError,
  } = useSingleLocationReferenceState();

  return (
    <SingleLocationMovementSection
      title="Record receipt"
      description="Increase warehouse stock when incoming goods are received."
      idPrefix="stock-receipt"
      submitLabel="Record receipt"
      pendingLabel="Recording..."
      isPending={receiptMutation.isPending}
      serverError={formatApiError(
        receiptMutation.error,
        'Failed to record receipt.',
      )}
      feedback={feedback}
      formVersion={formVersion}
      referenceLoading={referenceLoading}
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
              incrementFormVersion();
            },
          },
        );
      }}
    />
  );
}

export function StockIssueForm() {
  const issueMutation = useRecordIssueMutation();
  const {
    products,
    warehouses,
    formVersion,
    feedback,
    setFeedback,
    incrementFormVersion,
    referenceLoading,
    referenceError,
  } = useSingleLocationReferenceState();

  return (
    <SingleLocationMovementSection
      title="Record issue"
      description="Decrease warehouse stock when goods leave a warehouse."
      idPrefix="stock-issue"
      submitLabel="Record issue"
      pendingLabel="Recording..."
      isPending={issueMutation.isPending}
      serverError={formatApiError(
        issueMutation.error,
        'Failed to record issue.',
      )}
      feedback={feedback}
      formVersion={formVersion}
      referenceLoading={referenceLoading}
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
              incrementFormVersion();
            },
          },
        );
      }}
    />
  );
}
