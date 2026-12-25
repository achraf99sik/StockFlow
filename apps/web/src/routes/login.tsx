import { createFileRoute, useNavigate } from '@tanstack/react-router';
import { z } from 'zod';
import { LoginForm, redirectIfAuthenticated } from '@auth/index.js';

const loginSearchSchema = z.object({
  redirect: z.string().optional(),
});

export const Route = createFileRoute('/login')({
  validateSearch: loginSearchSchema,
  beforeLoad: ({ context }) => {
    redirectIfAuthenticated(context.store.getState().session);
  },
  component: LoginPage,
});

function LoginPage() {
  const navigate = useNavigate();
  const search = Route.useSearch();

  const handleSuccess = () => {
    const target = search.redirect;
    if (target && target.startsWith('/') && !target.startsWith('//')) {
      void navigate({ href: target });
      return;
    }
    void navigate({ to: '/onboarding' });
  };

  return (
    <main>
      <h1>Sign in to StockFlow</h1>
      <LoginForm onSuccess={handleSuccess} />
    </main>
  );
}
