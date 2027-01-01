import { useState } from 'react';
import { useForm } from '@tanstack/react-form';
import { formatApiError } from '@shared/api/errors.js';
import {
  NumberField,
  SelectField,
  TextAreaField,
  TextField,
} from '@shared/ui/FormFields.js';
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
import { StockMovementFormShell } from './StockMovementFormShell.js';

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
    <StockMovementFormShell
      title="Adjust stock"
      description="Correct stock quantities with a reason. Use a positive quantity to increase stock or a negative quantity to decrease it."
      feedback={feedback}
      referenceLoading={productsQuery.isPending || warehousesQuery.isPending}
      referenceError={referenceError}
      serverError={serverError}
      isPending={adjustMutation.isPending}
      submitLabel="Record adjustment"
      pendingLabel="Adjusting..."
      onSubmit={() => void form.handleSubmit()}
    >
      <form.Field name="productId">
        {(field) => (
          <ProductSelect
            id="stock-adjustment-product"
            name="productId"
            field={field}
            products={products}
          />
        )}
      </form.Field>

      <form.Field name="warehouseId">
        {(field) => (
          <WarehouseSelect
            id="stock-adjustment-warehouse"
            name="warehouseId"
            field={field}
            warehouses={warehouses}
          />
        )}
      </form.Field>

      <form.Field name="quantity">
        {(field) => (
          <NumberField
            id="stock-adjustment-quantity"
            name="quantity"
            label="Quantity change"
            field={field}
          />
        )}
      </form.Field>

      <form.Field name="reasonCode">
        {(field) => (
          <SelectField
            id="stock-adjustment-reason"
            name="reasonCode"
            label="Reason"
            field={field}
            options={ADJUSTMENT_REASON_OPTIONS}
          />
        )}
      </form.Field>

      <form.Field name="reference">
        {(field) => (
          <TextField
            id="stock-adjustment-reference"
            name="reference"
            label="Reference"
            field={field}
          />
        )}
      </form.Field>

      <form.Field name="notes">
        {(field) => (
          <TextAreaField
            id="stock-adjustment-notes"
            name="notes"
            label="Notes"
            field={field}
          />
        )}
      </form.Field>

      <form.Field name="occurredAt">
        {(field) => (
          <TextField
            id="stock-adjustment-occurred-at"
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
