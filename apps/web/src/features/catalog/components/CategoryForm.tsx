import { useForm } from '@tanstack/react-form';
import {
  CategoryFormSchema,
  formatFieldError,
  type CategoryFormValues,
} from '../model/catalog.forms.js';

export interface CategoryFormProps {
  idPrefix: string;
  initialValues?: CategoryFormValues;
  submitLabel: string;
  pendingLabel?: string;
  isPending: boolean;
  serverError?: string | null;
  onSubmit: (values: CategoryFormValues) => void;
  onCancel?: () => void;
}

export function CategoryForm({
  idPrefix,
  initialValues,
  submitLabel,
  pendingLabel = 'Saving...',
  isPending,
  serverError,
  onSubmit,
  onCancel,
}: CategoryFormProps) {
  const form = useForm({
    defaultValues: initialValues ?? { name: '', description: '' },
    validators: { onSubmit: CategoryFormSchema },
    onSubmit: ({ value }) => {
      onSubmit(CategoryFormSchema.parse(value));
    },
  });

  return (
    <form
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        void form.handleSubmit();
      }}
    >
      <form.Field name="name">
        {(field) => (
          <div>
            <label htmlFor={`${idPrefix}-name`}>Category name</label>
            <input
              id={`${idPrefix}-name`}
              name="name"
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

      <form.Field name="description">
        {(field) => (
          <div>
            <label htmlFor={`${idPrefix}-description`}>Description</label>
            <textarea
              id={`${idPrefix}-description`}
              name="description"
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

      <button type="submit" disabled={isPending}>
        {isPending ? pendingLabel : submitLabel}
      </button>
      {onCancel && (
        <button type="button" onClick={onCancel} disabled={isPending}>
          Cancel
        </button>
      )}
    </form>
  );
}
