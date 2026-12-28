import { createFileRoute, Link, useNavigate } from '@tanstack/react-router';
import { RegisterForm, redirectIfAuthenticated } from '@auth/index.js';

export const Route = createFileRoute('/register')({
  beforeLoad: ({ context }) => {
    redirectIfAuthenticated(context.store.getState().session);
  },
  component: RegisterPage,
});

function RegisterPage() {
  const navigate = useNavigate();

  return (
    <main>
      <h1>Create an account</h1>
      <RegisterForm onSuccess={() => void navigate({ to: '/login' })} />
      <p>
        Already have an account? <Link to="/login">Sign in</Link>
      </p>
    </main>
  );
}
