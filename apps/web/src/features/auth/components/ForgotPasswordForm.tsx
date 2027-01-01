import { RequestPasswordResetRequestSchema } from '@stockflow/contracts';
import { useForm } from '@tanstack/react-form';
import { useRequestPasswordResetMutation } from '@auth/api/auth.queries.js';
import { formatApiError } from '@shared/api/errors.js';
import { Button } from '@shared/ui/Button.js';
import { TextField } from '@shared/ui/FormFields.js';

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
          <TextField
            id="forgot-password-email"
            name="email"
            label="Email"
            field={field}
            type="email"
            autoComplete="email"
          />
        )}
      </form.Field>

      {serverError && <p role="alert">{serverError}</p>}

      <Button
        type="submit"
        variant="primary"
        className="w-full"
        disabled={requestReset.isPending}
      >
        {requestReset.isPending ? 'Sending...' : 'Send reset instructions'}
      </Button>
    </form>
  );
}
