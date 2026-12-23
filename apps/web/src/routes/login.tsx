import { LoginForm } from '@auth/index';
import { createFileRoute, useNavigate } from '@tanstack/react-router';

export const Route = createFileRoute('/login')({
  component: LoginPage,
});

function LoginPage() {
  const navigate = useNavigate();

  return (
    <main>
      <h1>Sign in to StockFlow</h1>
      <LoginForm onSuccess={() => void navigate({ to: '/onboarding' })} />
    </main>
  );
}
