import { RequestPasswordResetRequestSchema } from '@stockflow/contracts';
import { useForm } from '@tanstack/react-form';
import { useRequestPasswordResetMutation } from '@auth/api/auth.queries.js';
import { formatApiError } from '@shared/api/errors.js';
import { formatAuthFieldError } from '../model/auth.forms.js';

export function ForgotPasswordForm() {
  const requestReset = useRequestPasswordResetMutation();

  const form = useForm({
    defaultValues: { email: '' },
    validators: { onSubmit: RequestPasswordResetRequestSchema },
    onSubmit: ({ value }) => {
      requestReset.mutate(value);
    },
  });

  const serverError = formatApiError(
    requestReset.error,
    'Failed to request a password reset.',
  );

  if (requestReset.isSuccess) {
    return (
      <p role="status">
        If an account exists for that email, a password reset link has been
        sent.
      </p>
    );
  }

  return (
    <form
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        void form.handleSubmit();
      }}
    >
      <form.Field name="email">
        {(field) => (
          <div>
            <label htmlFor="forgot-password-email">Email</label>
            <input
              id="forgot-password-email"
              name="email"
              type="email"
              autoComplete="email"
              value={field.state.value}
              onBlur={field.handleBlur}
              onChange={(event) => field.handleChange(event.target.value)}
            />
            {field.state.meta.errors.length > 0 && (
              <p role="alert">
                {field.state.meta.errors
                  .map(formatAuthFieldError)
                  .join(', ')}
              </p>
            )}
          </div>
        )}
      </form.Field>

      {serverError && <p role="alert">{serverError}</p>}

      <button type="submit" disabled={requestReset.isPending}>
        {requestReset.isPending ? 'Sending...' : 'Send reset instructions'}
      </button>
    </form>
  );
}
