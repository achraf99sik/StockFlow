import { useForm } from '@tanstack/react-form';
import { formatApiError } from '@shared/api/errors.js';
import { Button } from '@shared/ui/Button.js';
import { TextAreaField } from '@shared/ui/FormFields.js';
import { useCancelInventoryCountMutation } from '../api/counting.queries.js';
import {
  CancelInventoryCountFormSchema,
  buildCancelInventoryCountBody,
} from '../model/counting.forms.js';

export interface CancelCountFormProps {
  sessionId: string;
  onCancelled: () => void;
  onKeepCounting: () => void;
}

export function CancelCountForm({
  sessionId,
  onCancelled,
  onKeepCounting,
}: CancelCountFormProps) {
  const cancelMutation = useCancelInventoryCountMutation();
  const serverError = formatApiError(
    cancelMutation.error,
    'Failed to cancel inventory count.',
  );

  const form = useForm({
    defaultValues: { reason: '' },
    validators: { onSubmit: CancelInventoryCountFormSchema },
    onSubmit: ({ value }) => {
      const values = CancelInventoryCountFormSchema.parse(value);
      cancelMutation.mutate(
        {
          sessionId,
          body: buildCancelInventoryCountBody(values),
        },
        {
          onSuccess: () => {
            onCancelled();
          },
        },
      );
    },
  });

  return (
    <section className="border-rose-200 bg-rose-50/60">
      <h3>Cancel inventory count</h3>
      <p>Cancelling closes this count without posting any stock adjustments.</p>
      <form
        noValidate
        onSubmit={(event) => {
          event.preventDefault();
          void form.handleSubmit();
        }}
      >
        <form.Field name="reason">
          {(field) => (
            <TextAreaField
              id="count-cancel-reason"
              name="reason"
              label="Cancellation reason"
              field={field}
            />
          )}
        </form.Field>

        {serverError && <p role="alert">{serverError}</p>}

        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="submit"
            variant="danger"
            disabled={cancelMutation.isPending}
          >
            {cancelMutation.isPending
              ? 'Cancelling...'
              : 'Confirm cancellation'}
          </Button>
          <Button
            type="button"
            variant="secondary"
            disabled={cancelMutation.isPending}
            onClick={onKeepCounting}
          >
            Keep counting
          </Button>
        </div>
      </form>
    </section>
  );
}
