import { createFileRoute, Link, useNavigate } from '@tanstack/react-router';
import { z } from 'zod';
import { type LoginResult } from '@auth/api/auth.queries.js';
import { LoginForm } from '@auth/components/LoginForm.js';
import { redirectIfAuthenticated } from '@auth/model/guards.js';
import { AuthLayout } from '@shared/ui/templates/AuthLayout.js';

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

    void navigate({ to: '/dashboard' });
  };

  return (
    <AuthLayout
      title="Sign in to StockFlow"
      description="Use your work account to manage inventory, stock movements, and reports."
      footer={
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Link to="/forgot-password">Forgot password?</Link>
          <span>
            New to StockFlow? <Link to="/register">Create an account</Link>
          </span>
        </div>
      }
    >
      <LoginForm onSuccess={handleSuccess} />
    </AuthLayout>
  );
}
