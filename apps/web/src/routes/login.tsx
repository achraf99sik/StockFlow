import { createFileRoute, Link, useNavigate } from '@tanstack/react-router';
import { z } from 'zod';
import {
  LoginForm,
  redirectIfAuthenticated,
  type LoginResult,
} from '@auth/index.js';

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

  const handleSuccess = (session: LoginResult) => {
    const target = search.redirect;
    const safeTarget =
      target && target.startsWith('/') && !target.startsWith('//')
        ? target
        : undefined;

    if (!session.organizationId) {
      void navigate({
        to: '/onboarding',
        search: { redirect: safeTarget },
      });
      return;
    }

    if (safeTarget) {
      void navigate({ href: safeTarget });
      return;
    }

    void navigate({ to: '/' });
  };

  return (
    <main>
      <h1>Sign in to StockFlow</h1>
      <LoginForm onSuccess={handleSuccess} />
      <p>
        <Link to="/forgot-password">Forgot password?</Link>
      </p>
    </main>
  );
}
