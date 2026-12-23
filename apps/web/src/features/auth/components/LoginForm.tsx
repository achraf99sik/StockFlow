import { LoginRequestSchema } from '@stockflow/contracts';
import { useForm } from '@tanstack/react-form';
import { ApiClientError } from '@shared/api/index.js';
import { useLoginMutation } from '@auth/api/auth.queries.js';

export interface LoginFormProps {
  onSuccess: () => void;
}

export function LoginForm({ onSuccess }: LoginFormProps) {
  const login = useLoginMutation();

  const form = useForm({
    defaultValues: { email: '', password: '' },
    validators: { onSubmit: LoginRequestSchema },
    onSubmit: ({ value }) => login.mutate(value, { onSuccess }),
  });

  const serverError =
    login.error instanceof ApiClientError
      ? login.error.messages.join(' ')
      : login.error
        ? 'Login failed.'
        : null;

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
            <div>
              <label htmlFor={name}>{name === 'email' ? 'Email' : 'Password'}</label>
              <input
                id={name}
                name={name}
                type={name}
                autoComplete={name === 'email' ? 'email' : 'current-password'}
                value={field.state.value}
                onBlur={field.handleBlur}
                onChange={(e) => field.handleChange(e.target.value)}
              />
              {field.state.meta.errors.length > 0 && (
                <p role="alert">
                  {field.state.meta.errors.map((error) => error?.message).join(', ')}
                </p>
              )}
            </div>
          )}
        </form.Field>
      ))}

      {serverError && <p role="alert">{serverError}</p>}

      <button type="submit" disabled={login.isPending}>
        {login.isPending ? 'Signing in...' : 'Sign in'}
      </button>
    </form>
  );
}