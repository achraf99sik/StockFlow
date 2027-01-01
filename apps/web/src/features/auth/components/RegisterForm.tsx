import { RegisterRequestSchema } from '@stockflow/contracts';
import { useForm } from '@tanstack/react-form';
import {
  useRegisterMutation,
  type RegisterBody,
} from '@auth/api/auth.queries.js';
import { formatApiError } from '@shared/api/errors';
import { Button } from '@shared/ui/Button.js';
import { AuthTextFieldList } from './AuthTextFieldList.js';

export interface RegisterFormProps {
  onSuccess: () => void;
}

const fields: ReadonlyArray<{
  name: keyof RegisterBody;
  label: string;
  type: 'text' | 'email' | 'password';
  autoComplete: string;
}> = [
  {
    name: 'firstName',
    label: 'First name',
    type: 'text',
    autoComplete: 'given-name',
  },
  {
    name: 'lastName',
    label: 'Last name',
    type: 'text',
    autoComplete: 'family-name',
  },
  { name: 'email', label: 'Email', type: 'email', autoComplete: 'email' },
  {
    name: 'password',
    label: 'Password',
    type: 'password',
    autoComplete: 'new-password',
  },
];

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
      <AuthTextFieldList form={form} idPrefix="register" fields={fields} />

      {serverError && <p role="alert">{serverError}</p>}

      <Button
        type="submit"
        variant="primary"
        className="w-full"
        disabled={register.isPending}
      >
        {register.isPending ? 'Creating account...' : 'Create account'}
      </Button>
    </form>
  );
}
