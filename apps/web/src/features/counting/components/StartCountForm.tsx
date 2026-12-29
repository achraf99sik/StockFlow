import { useMemo } from 'react';
import { useForm } from '@tanstack/react-form';
import { useQuery } from '@tanstack/react-query';
import { formatFieldError } from '@catalog/model/catalog.forms.js';
import { warehousesQueryOptions } from '@catalog/api/catalog.queries.js';
import { formatApiError } from '@shared/api/errors.js';
import {
  useStartInventoryCountMutation,
  type CountingSession,
} from '../api/counting.queries.js';
import {
  StartInventoryCountFormSchema,
  buildStartInventoryCountBody,
} from '../model/counting.forms.js';

export interface StartCountFormProps {
  onStarted: (session: CountingSession) => void;
}

export function StartCountForm({ onStarted }: StartCountFormProps) {
  const startMutation = useStartInventoryCountMutation();
  const warehousesQuery = useQuery(warehousesQueryOptions());
  const warehouses = useMemo(
    () =>
      (warehousesQuery.data ?? []).filter(
        (warehouse) => warehouse.isActive && !warehouse.deletedAt,
      ),
    [warehousesQuery.data],
  );
  const serverError = formatApiError(
    startMutation.error,
    'Failed to start inventory count.',
  );

  const form = useForm({
    defaultValues: {
      warehouseId: '',
      name: '',
    },
    validators: { onSubmit: StartInventoryCountFormSchema },
    onSubmit: ({ value }) => {
      const values = StartInventoryCountFormSchema.parse(value);
      startMutation.mutate(buildStartInventoryCountBody(values), {
        onSuccess: (session) => {
          form.reset();
          onStarted(session);
        },
      });
    },
  });

  return (
    <section>
      <h2>Start inventory count</h2>
      <p>
        Start a physical count by snapshotting the active stock balances in a
        warehouse. Record counted quantities as items are checked.
      </p>
      <form
        noValidate
        onSubmit={(event) => {
          event.preventDefault();
          void form.handleSubmit();
        }}
      >
        {warehousesQuery.isPending && <p>Loading warehouses...</p>}
        {warehousesQuery.isError && (
          <p role="alert">
            {formatApiError(
              warehousesQuery.error,
              'Failed to load warehouses.',
            )}
          </p>
        )}
        {warehousesQuery.isSuccess && warehouses.length === 0 && (
          <p>No active warehouses are available. Create a warehouse first.</p>
        )}

        <form.Field name="warehouseId">
          {(field) => (
            <div>
              <label htmlFor="count-start-warehouse">Warehouse</label>
              <select
                id="count-start-warehouse"
                name="warehouseId"
                value={field.state.value}
                onBlur={field.handleBlur}
                onChange={(event) => field.handleChange(event.target.value)}
              >
                <option value="">Select warehouse</option>
                {warehouses.map((warehouse) => (
                  <option key={warehouse.id} value={warehouse.id}>
                    {warehouse.name} ({warehouse.code})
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

        <form.Field name="name">
          {(field) => (
            <div>
              <label htmlFor="count-start-name">Count name</label>
              <input
                id="count-start-name"
                name="name"
                type="text"
                maxLength={200}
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

        <button type="submit" disabled={startMutation.isPending}>
          {startMutation.isPending ? 'Starting count...' : 'Start count'}
        </button>
      </form>
    </section>
  );
}
