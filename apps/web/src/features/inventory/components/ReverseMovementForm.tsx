import { useForm } from '@tanstack/react-form';
import { formatFieldError } from '@catalog/model/catalog.forms.js';
import { formatApiError } from '@shared/api/errors.js';
import { formatDateTime } from '@shared/lib/format.js';
import {
  useReverseStockMovementMutation,
  type InventoryMovement,
} from '../api/inventory.queries.js';
import {
  ReverseStockMovementFormSchema,
  buildReverseStockMovementBody,
  createIdempotencyKey,
  movementTypeLabel,
} from '../model/inventory.forms.js';

export interface ReverseMovementFormProps {
  movement: InventoryMovement;
  onSuccess: () => void;
  onCancel: () => void;
}

export function ReverseMovementForm({
  movement,
  onSuccess,
  onCancel,
}: ReverseMovementFormProps) {
  const reverseMutation = useReverseStockMovementMutation();
  const serverError = formatApiError(
    reverseMutation.error,
    'Failed to reverse stock movement.',
  );

  const form = useForm({
    defaultValues: { reason: '' },
    validators: { onSubmit: ReverseStockMovementFormSchema },
    onSubmit: ({ value }) => {
      const values = ReverseStockMovementFormSchema.parse(value);
      reverseMutation.mutate(
        {
          movementId: movement.id,
          body: buildReverseStockMovementBody(
            values,
            createIdempotencyKey(),
          ),
        },
        { onSuccess },
      );
    },
  });

  return (
    <section>
      <h3>Reverse movement</h3>
      <p>
        {movementTypeLabel(movement.type)} recorded{' '}
        <time dateTime={movement.occurredAt}>
          {formatDateTime(movement.occurredAt)}
        </time>
        . Reversing creates a compensating movement.
      </p>
      <form
        noValidate
        onSubmit={(event) => {
          event.preventDefault();
          void form.handleSubmit();
        }}
      >
        <form.Field name="reason">
          {(field) => (
            <div>
              <label htmlFor="stock-reversal-reason">Reversal reason</label>
              <textarea
                id="stock-reversal-reason"
                name="reason"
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

        <button type="submit" disabled={reverseMutation.isPending}>
          {reverseMutation.isPending
            ? 'Reversing...'
            : 'Confirm reversal'}
        </button>
        <button
          type="button"
          disabled={reverseMutation.isPending}
          onClick={onCancel}
        >
          Cancel
        </button>
      </form>
    </section>
  );
}
