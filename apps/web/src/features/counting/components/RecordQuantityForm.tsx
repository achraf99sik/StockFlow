import { useForm } from '@tanstack/react-form';
import { formatApiError } from '@shared/api/errors.js';
import { Button } from '@shared/ui/Button.js';
import { NumberField, TextAreaField } from '@shared/ui/FormFields.js';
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
    <section className="border-brand-200 bg-brand-50/50">
      <h3>Record count: {productLabel}</h3>
      <p>Enter the physically counted quantity and any notes for this item.</p>
      <form
        noValidate
        onSubmit={(event) => {
          event.preventDefault();
          void form.handleSubmit();
        }}
      >
        <form.Field name="countedQuantity">
          {(field) => (
            <NumberField
              id="count-record-quantity"
              name="countedQuantity"
              label="Counted quantity"
              field={field}
              min="0"
            />
          )}
        </form.Field>

        <form.Field name="notes">
          {(field) => (
            <TextAreaField
              id="count-record-notes"
              name="notes"
              label="Count notes"
              field={field}
            />
          )}
        </form.Field>

        {serverError && <p role="alert">{serverError}</p>}

        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="submit"
            variant="primary"
            disabled={recordMutation.isPending}
          >
            {recordMutation.isPending ? 'Saving...' : 'Save count'}
          </Button>
          <Button
            type="button"
            variant="secondary"
            disabled={recordMutation.isPending}
            onClick={onCancel}
          >
            Cancel entry
          </Button>
        </div>
      </form>
    </section>
  );
}
