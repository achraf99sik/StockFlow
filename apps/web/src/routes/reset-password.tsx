import { createFileRoute, Link } from '@tanstack/react-router';
import { z } from 'zod';
import { ResetPasswordForm } from '@auth/index.js';

const resetPasswordSearchSchema = z.object({
  token: z.string().optional(),
});

export const Route = createFileRoute('/reset-password')({
  validateSearch: resetPasswordSearchSchema,
  component: ResetPasswordPage,
});

function ResetPasswordPage() {
  const search = Route.useSearch();

  return (
    <main>
      <h1>Choose a new password</h1>
      <ResetPasswordForm initialToken={search.token ?? ''} />
      <p>
        <Link to="/login">Back to sign in</Link>
      </p>
    </main>
  );
}
