import { useState } from 'react';
import { useForm } from '@tanstack/react-form';
import { useQuery } from '@tanstack/react-query';
import { ADJUSTMENT_REASON_OPTIONS } from '@inventory/model/inventory.forms.js';
import {
  ProductSelect,
  WarehouseSelect,
} from '@inventory/components/StockReferenceSelects.js';
import { formatApiError } from '@shared/api/errors.js';
import { Button } from '@shared/ui/Button.js';
import {
  NumberField,
  SelectField,
  TextAreaField,
  TextField,
} from '@shared/ui/FormFields.js';
import {
  localCachedDataQueryOptions,
  syncMetaQueryOptions,
  useQueueOfflineOperationMutation,
} from '../api/sync.queries.js';
import {
  OFFLINE_MOVEMENT_TYPE_OPTIONS,
  OfflineStockMovementFormSchema,
  buildLocalSyncOperation,
  createSyncUuid,
  type OfflineMovementType,
} from '../model/sync.forms.js';

export interface OfflineMovementFormProps {
  organizationId: string;
}

export function OfflineMovementForm({
  organizationId,
}: OfflineMovementFormProps) {
  const metaQuery = useQuery(syncMetaQueryOptions(organizationId));
  const cachedDataQuery = useQuery(localCachedDataQueryOptions(organizationId));
  const queueMutation = useQueueOfflineOperationMutation(organizationId);
  const [movementType, setMovementType] =
    useState<OfflineMovementType>('RECEIPT');
  const [feedback, setFeedback] = useState<string | null>(null);

  const meta = metaQuery.data;
  const cachedData = cachedDataQuery.data;
  const products = cachedData?.products ?? [];
  const warehouses = cachedData?.warehouses ?? [];
  const referenceReady = Boolean(
    cachedData && products.length > 0 && warehouses.length > 0,
  );
  const serverError = formatApiError(
    queueMutation.error,
    'Failed to save offline operation.',
  );

  const form = useForm({
    defaultValues: {
      type: 'RECEIPT' as OfflineMovementType,
      productId: '',
      warehouseId: '',
      sourceWarehouseId: '',
      destinationWarehouseId: '',
      quantity: '',
      reasonCode: 'CORRECTION',
      reference: '',
      notes: '',
      occurredAt: '',
    },
    validators: { onSubmit: OfflineStockMovementFormSchema },
    onSubmit: ({ value }) => {
      if (!meta) return;
      const values = OfflineStockMovementFormSchema.parse(value);
      const operationId = createSyncUuid();
      const operation = buildLocalSyncOperation({
        operationId,
        organizationId,
        deviceId: meta.deviceId,
        values,
      });

      setFeedback(null);
      queueMutation.mutate(operation, {
        onSuccess: () => {
          setFeedback(
            'Offline stock movement saved. Synchronize when online to post it.',
          );
          form.reset();
          setMovementType('RECEIPT');
        },
      });
    },
  });

  return (
    <section>
      <header className="space-y-1">
        <h3>Record stock movement offline</h3>
        <p>
          Queue a stock movement in local IndexedDB storage. It combines with
          previously cached products and warehouses and syncs when connectivity
          is available.
        </p>
      </header>

      {metaQuery.isPending && (
        <p className="text-slate-500">Preparing local device...</p>
      )}
      {metaQuery.isError && (
        <p role="alert">
          {formatApiError(
            metaQuery.error,
            'Failed to prepare local device identity.',
          )}
        </p>
      )}
      {cachedDataQuery.isPending && (
        <p className="text-slate-500">Loading cached reference data...</p>
      )}
      {cachedDataQuery.isSuccess && !referenceReady && (
        <p className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-amber-800">
          Cached products and warehouses are required before queuing offline
          operations. Refresh cached reference data first.
        </p>
      )}
      {feedback && <p role="status">{feedback}</p>}

      <form
        noValidate
        className="grid gap-5 sm:grid-cols-2"
        onSubmit={(event) => {
          event.preventDefault();
          void form.handleSubmit();
        }}
      >
        <form.Field name="type">
          {(field) => (
            <SelectField
              id="offline-movement-type"
              name="type"
              label="Movement type"
              field={field}
              options={OFFLINE_MOVEMENT_TYPE_OPTIONS}
              onChange={setMovementType}
            />
          )}
        </form.Field>

        <form.Field name="productId">
          {(field) => (
            <ProductSelect
              id="offline-movement-product"
              name="productId"
              field={field}
              products={products}
            />
          )}
        </form.Field>

        {movementType === 'TRANSFER' ? (
          <>
            <form.Field name="sourceWarehouseId">
              {(field) => (
                <WarehouseSelect
                  id="offline-movement-source"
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
                  id="offline-movement-destination"
                  name="destinationWarehouseId"
                  label="Destination warehouse"
                  field={field}
                  warehouses={warehouses}
                />
              )}
            </form.Field>
          </>
        ) : (
          <form.Field name="warehouseId">
            {(field) => (
              <WarehouseSelect
                id="offline-movement-warehouse"
                name="warehouseId"
                field={field}
                warehouses={warehouses}
              />
            )}
          </form.Field>
        )}

        <form.Field name="quantity">
          {(field) => (
            <NumberField
              id="offline-movement-quantity"
              name="quantity"
              label={
                movementType === 'ADJUSTMENT' ? 'Quantity change' : 'Quantity'
              }
              field={field}
              min={movementType === 'ADJUSTMENT' ? undefined : '0.001'}
            />
          )}
        </form.Field>

        {movementType === 'ADJUSTMENT' && (
          <form.Field name="reasonCode">
            {(field) => (
              <SelectField
                id="offline-movement-reason"
                name="reasonCode"
                label="Reason"
                field={field}
                options={ADJUSTMENT_REASON_OPTIONS}
              />
            )}
          </form.Field>
        )}

        <form.Field name="reference">
          {(field) => (
            <TextField
              id="offline-movement-reference"
              name="reference"
              label="Reference"
              field={field}
            />
          )}
        </form.Field>

        <div className="sm:col-span-2">
          <form.Field name="notes">
            {(field) => (
              <TextAreaField
                id="offline-movement-notes"
                name="notes"
                label="Notes"
                field={field}
              />
            )}
          </form.Field>
        </div>

        <form.Field name="occurredAt">
          {(field) => (
            <TextField
              id="offline-movement-occurred-at"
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
          <Button
            type="submit"
            variant="primary"
            disabled={queueMutation.isPending || !meta || !referenceReady}
          >
            {queueMutation.isPending
              ? 'Saving locally...'
              : 'Queue offline movement'}
          </Button>
        </div>
      </form>
    </section>
  );
}
