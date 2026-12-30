import { LoginRequestSchema } from '@stockflow/contracts';
import { useForm } from '@tanstack/react-form';
import { useLoginMutation, type LoginResult } from '@auth/api/auth.queries.js';
import { formatApiError } from '@shared/api/errors';
import { Button } from '@shared/ui/Button.js';
import { TextField } from '@shared/ui/FormFields.js';

export interface LoginFormProps {
  onSuccess: (session: LoginResult) => void;
}

export function LoginForm({ onSuccess }: LoginFormProps) {
  const login = useLoginMutation();

  const form = useForm({
    defaultValues: { email: '', password: '' },
    validators: { onSubmit: LoginRequestSchema },
    onSubmit: ({ value }) => login.mutate(value, { onSuccess }),
  });

  const serverError = formatApiError(login.error, 'Login failed.');

  return (
    <form
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        void form.handleSubmit();
      }}
    >
      {(['email', 'password'] as const).map((name) => (
        <form.Field key={name} name={name}>
          {(field) => (
            <TextField
              id={name}
              name={name}
              label={name === 'email' ? 'Email' : 'Password'}
              field={field}
              type={name}
              autoComplete={name === 'email' ? 'email' : 'current-password'}
            />
          )}
        </form.Field>
      ))}

      {serverError && <p role="alert">{serverError}</p>}

      <Button
        type="submit"
        variant="primary"
        className="w-full"
        disabled={login.isPending}
      >
        {login.isPending ? 'Signing in...' : 'Sign in'}
      </Button>
    </form>
  );
}
