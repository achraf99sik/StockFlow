import { useForm } from '@tanstack/react-form';
import { useResetPasswordMutation } from '@auth/api/auth.queries.js';
import { formatApiError } from '@shared/api/errors.js';
import { Button } from '@shared/ui/Button.js';
import { AuthTextFieldList } from './AuthTextFieldList.js';
import { ResetPasswordFormSchema } from '../model/auth.forms.js';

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
      <AuthTextFieldList
        form={form}
        idPrefix="reset-password"
        fields={fields}
      />

      {serverError && <p role="alert">{serverError}</p>}

      <Button
        type="submit"
        variant="primary"
        className="w-full"
        disabled={resetPassword.isPending}
      >
        {resetPassword.isPending ? 'Updating password...' : 'Reset password'}
      </Button>
    </form>
  );
}
