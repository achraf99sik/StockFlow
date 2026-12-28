import { RegisterRequestSchema } from '@stockflow/contracts';
import { useForm } from '@tanstack/react-form';
import { useRegisterMutation, type RegisterBody } from '@auth/api/auth.queries.js';
import { formatApiError } from '@shared/api/errors';

export interface RegisterFormProps {
  onSuccess: () => void;
}

const fields: ReadonlyArray<{
  name: keyof RegisterBody;
  label: string;
  type: 'text' | 'email' | 'password';
  autoComplete: string;
}> = [
  { name: 'firstName', label: 'First name', type: 'text', autoComplete: 'given-name' },
  { name: 'lastName', label: 'Last name', type: 'text', autoComplete: 'family-name' },
  { name: 'email', label: 'Email', type: 'email', autoComplete: 'email' },
  { name: 'password', label: 'Password', type: 'password', autoComplete: 'new-password' },
];

function formatFieldError(error: unknown): string {
  if (typeof error === 'string') return error;
  if (error && typeof error === 'object' && 'message' in error && typeof error.message === 'string') {
    return error.message;
  }
  return 'Invalid value';
}

export function RegisterForm({ onSuccess }: RegisterFormProps) {
  const register = useRegisterMutation();

  const form = useForm({
    defaultValues: {
      email: '',
      password: '',
      firstName: '',
      lastName: '',
    },
    validators: { onSubmit: RegisterRequestSchema },
    onSubmit: ({ value }) => {
      register.mutate(value, { onSuccess });
    },
  });

  const serverError = formatApiError(register.error, 'Registration failed.');

  return (
    <form
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        void form.handleSubmit();
      }}
    >
      {fields.map(({ name, label, type, autoComplete }) => (
        <form.Field key={name} name={name}>
          {(field) => (
            <div>
              <label htmlFor={`register-${name}`}>{label}</label>
              <input
                id={`register-${name}`}
                name={name}
                type={type}
                autoComplete={autoComplete}
                value={field.state.value}
                onBlur={field.handleBlur}
                onChange={(e) => field.handleChange(e.target.value)}
              />
              {field.state.meta.errors.length > 0 && (
                <p role="alert">
                  {field.state.meta.errors.map(formatFieldError).join(', ')}
                </p>
              )}
            </div>
          )}
        </form.Field>
      ))}

      {serverError && <p role="alert">{serverError}</p>}

      <button type="submit" disabled={register.isPending}>
        {register.isPending ? 'Creating account...' : 'Create account'}
      </button>
    </form>
  );
}
