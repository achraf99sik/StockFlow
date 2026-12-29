import { useState } from 'react';
import { useForm } from '@tanstack/react-form';
import { useQuery } from '@tanstack/react-query';
import { formatFieldError } from '@catalog/model/catalog.forms.js';
import { ADJUSTMENT_REASON_OPTIONS } from '@inventory/model/inventory.forms.js';
import { ProductSelect, WarehouseSelect } from '@inventory/components/StockReferenceSelects.js';
import { formatApiError } from '@shared/api/errors.js';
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
  const cachedDataQuery = useQuery(
    localCachedDataQueryOptions(organizationId),
  );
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
      <h3>Record stock movement offline</h3>
      <p>
        Queue a stock movement in local IndexedDB storage. It combines with
        previously cached products and warehouses and syncs when connectivity
        is available.
      </p>

      {metaQuery.isPending && <p>Preparing local device...</p>}
      {metaQuery.isError && (
        <p role="alert">
          {formatApiError(
            metaQuery.error,
            'Failed to prepare local device identity.',
          )}
        </p>
      )}
      {cachedDataQuery.isPending && <p>Loading cached reference data...</p>}
      {cachedDataQuery.isSuccess && !referenceReady && (
        <p>
          Cached products and warehouses are required before queuing offline
          operations. Refresh cached reference data first.
        </p>
      )}
      {feedback && <p role="status">{feedback}</p>}

      <form
        noValidate
        onSubmit={(event) => {
          event.preventDefault();
          void form.handleSubmit();
        }}
      >
        <form.Field name="type">
          {(field) => (
            <div>
              <label htmlFor="offline-movement-type">Movement type</label>
              <select
                id="offline-movement-type"
                name="type"
                value={field.state.value}
                onBlur={field.handleBlur}
                onChange={(event) => {
                  const nextType = event.target
                    .value as OfflineMovementType;
                  field.handleChange(nextType);
                  setMovementType(nextType);
                }}
              >
                {OFFLINE_MOVEMENT_TYPE_OPTIONS.map((option) => (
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

        <form.Field name="productId">
          {(field) => (
            <div>
              <ProductSelect
                id="offline-movement-product"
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

        {movementType === 'TRANSFER' ? (
          <>
            <form.Field name="sourceWarehouseId">
              {(field) => (
                <div>
                  <WarehouseSelect
                    id="offline-movement-source"
                    name="sourceWarehouseId"
                    label="Source warehouse"
                    value={field.state.value}
                    warehouses={warehouses}
                    onBlur={field.handleBlur}
                    onChange={(value) => field.handleChange(value)}
                  />
                  {field.state.meta.errors.length > 0 && (
                    <p role="alert">
                      {field.state.meta.errors
                        .map(formatFieldError)
                        .join(', ')}
                    </p>
                  )}
                </div>
              )}
            </form.Field>

            <form.Field name="destinationWarehouseId">
              {(field) => (
                <div>
                  <WarehouseSelect
                    id="offline-movement-destination"
                    name="destinationWarehouseId"
                    label="Destination warehouse"
                    value={field.state.value}
                    warehouses={warehouses}
                    onBlur={field.handleBlur}
                    onChange={(value) => field.handleChange(value)}
                  />
                  {field.state.meta.errors.length > 0 && (
                    <p role="alert">
                      {field.state.meta.errors
                        .map(formatFieldError)
                        .join(', ')}
                    </p>
                  )}
                </div>
              )}
            </form.Field>
          </>
        ) : (
          <form.Field name="warehouseId">
            {(field) => (
              <div>
                <WarehouseSelect
                  id="offline-movement-warehouse"
                  name="warehouseId"
                  value={field.state.value}
                  warehouses={warehouses}
                  onBlur={field.handleBlur}
                  onChange={(value) => field.handleChange(value)}
                />
                {field.state.meta.errors.length > 0 && (
                  <p role="alert">
                    {field.state.meta.errors
                      .map(formatFieldError)
                      .join(', ')}
                  </p>
                )}
              </div>
            )}
          </form.Field>
        )}

        <form.Field name="quantity">
          {(field) => (
            <div>
              <label htmlFor="offline-movement-quantity">
                {movementType === 'ADJUSTMENT'
                  ? 'Quantity change'
                  : 'Quantity'}
              </label>
              <input
                id="offline-movement-quantity"
                name="quantity"
                type="number"
                min={movementType === 'ADJUSTMENT' ? undefined : '0.001'}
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

        {movementType === 'ADJUSTMENT' && (
          <form.Field name="reasonCode">
            {(field) => (
              <div>
                <label htmlFor="offline-movement-reason">Reason</label>
                <select
                  id="offline-movement-reason"
                  name="reasonCode"
                  value={field.state.value}
                  onBlur={field.handleBlur}
                  onChange={(event) => field.handleChange(event.target.value)}
                >
                  {ADJUSTMENT_REASON_OPTIONS.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
                {field.state.meta.errors.length > 0 && (
                  <p role="alert">
                    {field.state.meta.errors
                      .map(formatFieldError)
                      .join(', ')}
                  </p>
                )}
              </div>
            )}
          </form.Field>
        )}

        <form.Field name="reference">
          {(field) => (
            <div>
              <label htmlFor="offline-movement-reference">Reference</label>
              <input
                id="offline-movement-reference"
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
              <label htmlFor="offline-movement-notes">Notes</label>
              <textarea
                id="offline-movement-notes"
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
              <label htmlFor="offline-movement-occurred-at">Occurred at</label>
              <input
                id="offline-movement-occurred-at"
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

        <button
          type="submit"
          disabled={
            queueMutation.isPending || !meta || !referenceReady
          }
        >
          {queueMutation.isPending
            ? 'Saving locally...'
            : 'Queue offline movement'}
        </button>
      </form>
    </section>
  );
}
