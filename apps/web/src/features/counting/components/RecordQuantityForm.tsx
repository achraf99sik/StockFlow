import { useForm } from '@tanstack/react-form';
import { formatFieldError } from '@catalog/model/catalog.forms.js';
import { formatApiError } from '@shared/api/errors.js';
import {
  useRecordPhysicalQuantityMutation,
  type CountingAttempt,
} from '../api/counting.queries.js';
import {
  RecordPhysicalQuantityFormSchema,
  buildRecordPhysicalQuantitiesBody,
  latestAcceptedAttempt,
  type CountingItem,
} from '../model/counting.forms.js';

export interface RecordQuantityFormProps {
  sessionId: string;
  item: CountingItem;
  productLabel: string;
  onRecorded: (attempt: CountingAttempt) => void;
  onCancel: () => void;
}

export function RecordQuantityForm({
  sessionId,
  item,
  productLabel,
  onRecorded,
  onCancel,
}: RecordQuantityFormProps) {
  const recordMutation = useRecordPhysicalQuantityMutation();
  const latestAttempt = latestAcceptedAttempt(item);
  const serverError = formatApiError(
    recordMutation.error,
    'Failed to record physical quantity.',
  );

  const form = useForm({
    defaultValues: {
      countedQuantity: latestAttempt?.countedQuantity ?? '',
      notes: latestAttempt?.notes ?? '',
    },
    validators: { onSubmit: RecordPhysicalQuantityFormSchema },
    onSubmit: ({ value }) => {
      const values = RecordPhysicalQuantityFormSchema.parse(value);
      recordMutation.mutate(
        {
          sessionId,
          body: buildRecordPhysicalQuantitiesBody(item.id, values),
        },
        {
          onSuccess: (attempt) => {
            onRecorded(attempt);
          },
        },
      );
    },
  });

  return (
    <section>
      <h3>Record count: {productLabel}</h3>
      <form
        noValidate
        onSubmit={(event) => {
          event.preventDefault();
          void form.handleSubmit();
        }}
      >
        <form.Field name="countedQuantity">
          {(field) => (
            <div>
              <label htmlFor="count-record-quantity">Counted quantity</label>
              <input
                id="count-record-quantity"
                name="countedQuantity"
                type="number"
                min="0"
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

        <form.Field name="notes">
          {(field) => (
            <div>
              <label htmlFor="count-record-notes">Count notes</label>
              <textarea
                id="count-record-notes"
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

        {serverError && <p role="alert">{serverError}</p>}

        <button type="submit" disabled={recordMutation.isPending}>
          {recordMutation.isPending ? 'Saving...' : 'Save count'}
        </button>
        <button
          type="button"
          disabled={recordMutation.isPending}
          onClick={onCancel}
        >
          Cancel entry
        </button>
      </form>
    </section>
  );
}
