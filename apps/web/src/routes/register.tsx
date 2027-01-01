import { createFileRoute, Link, useNavigate } from '@tanstack/react-router';
import { RegisterForm } from '@auth/components/RegisterForm.js';
import { redirectIfAuthenticated } from '@auth/model/guards.js';
import { AuthLayout } from '@shared/ui/templates/AuthLayout.js';

export const Route = createFileRoute('/register')({
  beforeLoad: ({ context }) => {
    redirectIfAuthenticated(context.store.getState().session);
  },
  component: RegisterPage,
});

function RegisterPage() {
  const navigate = useNavigate();

  return (
    <AuthLayout
      title="Create an account"
      description="Set up your StockFlow account. You can create or join an organization after signing in."
      footer={
        <p>
          Already have an account? <Link to="/login">Sign in</Link>
        </p>
      }
    >
      <RegisterForm onSuccess={() => void navigate({ to: '/login' })} />
    </AuthLayout>
  );
}
