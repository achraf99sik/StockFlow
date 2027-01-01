import { useState } from 'react';
import { useForm } from '@tanstack/react-form';
import { formatApiError } from '@shared/api/errors.js';
import {
  NumberField,
  TextAreaField,
  TextField,
} from '@shared/ui/FormFields.js';
import { useTransferStockMutation } from '../api/inventory.queries.js';
import {
  TransferStockFormSchema,
  buildTransferStockBody,
  createIdempotencyKey,
  type TransferStockFormValues,
} from '../model/inventory.forms.js';
import { useStockReferenceData } from '../model/useStockReferenceData.js';
import { ProductSelect, WarehouseSelect } from './StockReferenceSelects.js';
import { StockMovementFormShell } from './StockMovementFormShell.js';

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
      const values: TransferStockFormValues =
        TransferStockFormSchema.parse(value);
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
    <StockMovementFormShell
      title="Transfer stock"
      description="Move stock from one warehouse to another."
      feedback={feedback}
      referenceLoading={productsQuery.isPending || warehousesQuery.isPending}
      referenceError={referenceError}
      serverError={serverError}
      isPending={transferMutation.isPending}
      submitLabel="Transfer stock"
      pendingLabel="Transferring..."
      onSubmit={() => void form.handleSubmit()}
    >
      <form.Field name="productId">
        {(field) => (
          <ProductSelect
            id="stock-transfer-product"
            name="productId"
            field={field}
            products={products}
          />
        )}
      </form.Field>

      <form.Field name="sourceWarehouseId">
        {(field) => (
          <WarehouseSelect
            id="stock-transfer-source"
            name="sourceWarehouseId"
            label="Source warehouse"
            field={field}
            warehouses={warehouses}
          />
        )}
      </form.Field>

      <form.Field name="destinationWarehouseId">
        {(field) => (
          <WarehouseSelect
            id="stock-transfer-destination"
            name="destinationWarehouseId"
            label="Destination warehouse"
            field={field}
            warehouses={warehouses}
          />
        )}
      </form.Field>

      <form.Field name="quantity">
        {(field) => (
          <NumberField
            id="stock-transfer-quantity"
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
            id="stock-transfer-reference"
            name="reference"
            label="Reference"
            field={field}
          />
        )}
      </form.Field>

      <form.Field name="notes">
        {(field) => (
          <TextAreaField
            id="stock-transfer-notes"
            name="notes"
            label="Notes"
            field={field}
          />
        )}
      </form.Field>

      <form.Field name="occurredAt">
        {(field) => (
          <TextField
            id="stock-transfer-occurred-at"
            name="occurredAt"
            label="Occurred at"
            field={field}
            type="datetime-local"
          />
        )}
      </form.Field>
    </StockMovementFormShell>
  );
}
