import { useMemo } from 'react';
import { useForm } from '@tanstack/react-form';
import { useQuery } from '@tanstack/react-query';
import { warehousesQueryOptions } from '@catalog/api/catalog.queries.js';
import { formatApiError } from '@shared/api/errors.js';
import { Button } from '@shared/ui/Button.js';
import { SelectField, TextField } from '@shared/ui/FormFields.js';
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
      <header className="space-y-1">
        <h2>Start inventory count</h2>
        <p>
          Start a physical count by snapshotting the active stock balances in a
          warehouse. Record counted quantities as items are checked.
        </p>
      </header>
      <form
        noValidate
        className="grid gap-5 sm:grid-cols-2"
        onSubmit={(event) => {
          event.preventDefault();
          void form.handleSubmit();
        }}
      >
        {warehousesQuery.isPending && (
          <p className="text-slate-500 sm:col-span-2">
            Loading warehouses...
          </p>
        )}
        {warehousesQuery.isError && (
          <p role="alert" className="sm:col-span-2">
            {formatApiError(
              warehousesQuery.error,
              'Failed to load warehouses.',
            )}
          </p>
        )}
        {warehousesQuery.isSuccess && warehouses.length === 0 && (
          <p className="rounded-xl border border-dashed border-slate-300 bg-slate-50 px-4 py-3 text-slate-600 sm:col-span-2">
            No active warehouses are available. Create a warehouse first.
          </p>
        )}

        <form.Field name="warehouseId">
          {(field) => (
            <SelectField
              id="count-start-warehouse"
              name="warehouseId"
              label="Warehouse"
              field={field}
              placeholder="Select warehouse"
              options={warehouses.map((warehouse) => ({
                value: warehouse.id,
                label: `${warehouse.name} (${warehouse.code})`,
              }))}
            />
          )}
        </form.Field>

        <form.Field name="name">
          {(field) => (
            <TextField
              id="count-start-name"
              name="name"
              label="Count name"
              field={field}
              maxLength={200}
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
            disabled={startMutation.isPending}
          >
            {startMutation.isPending ? 'Starting count...' : 'Start count'}
          </Button>
        </div>
      </form>
    </section>
  );
}
