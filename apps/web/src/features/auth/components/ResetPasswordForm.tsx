import { useForm } from '@tanstack/react-form';
import { useResetPasswordMutation } from '@auth/api/auth.queries.js';
import { formatApiError } from '@shared/api/errors.js';
import {
  ResetPasswordFormSchema,
  formatAuthFieldError,
} from '../model/auth.forms.js';

const fields: ReadonlyArray<{
  name: 'token' | 'password' | 'confirmPassword';
  label: string;
  type: 'text' | 'password';
  autoComplete: string;
}> = [
  {
    name: 'token',
    label: 'Reset token',
    type: 'text',
    autoComplete: 'off',
  },
  {
    name: 'password',
    label: 'New password',
    type: 'password',
    autoComplete: 'new-password',
  },
  {
    name: 'confirmPassword',
    label: 'Confirm new password',
    type: 'password',
    autoComplete: 'new-password',
  },
];

export interface ResetPasswordFormProps {
  initialToken?: string;
}

export function ResetPasswordForm({
  initialToken = '',
}: ResetPasswordFormProps) {
  const resetPassword = useResetPasswordMutation();

  const form = useForm({
    defaultValues: {
      token: initialToken,
      password: '',
      confirmPassword: '',
    },
    validators: { onSubmit: ResetPasswordFormSchema },
    onSubmit: ({ value }) => {
      const parsed = ResetPasswordFormSchema.parse(value);
      resetPassword.mutate({
        token: parsed.token,
        password: parsed.password,
      });
    },
  });

  const serverError = formatApiError(
    resetPassword.error,
    'Failed to reset password.',
  );

  if (resetPassword.isSuccess) {
    return (
      <p role="status">
        Password updated. You can now sign in with your new password.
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
      {fields.map(({ name, label, type, autoComplete }) => (
        <form.Field key={name} name={name}>
          {(field) => (
            <div>
              <label htmlFor={`reset-password-${name}`}>{label}</label>
              <input
                id={`reset-password-${name}`}
                name={name}
                type={type}
                autoComplete={autoComplete}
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
      ))}

      {serverError && <p role="alert">{serverError}</p>}

      <button type="submit" disabled={resetPassword.isPending}>
        {resetPassword.isPending ? 'Updating password...' : 'Reset password'}
      </button>
    </form>
  );
}
