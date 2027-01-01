import { createFileRoute, Link } from '@tanstack/react-router';
import { z } from 'zod';
import { ResetPasswordForm } from '@auth/components/ResetPasswordForm.js';
import { AuthLayout } from '@shared/ui/templates/AuthLayout.js';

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
    <AuthLayout
      title="Choose a new password"
      description="Enter your reset token and a new password for your account."
      footer={
        <p>
          <Link to="/login">Back to sign in</Link>
        </p>
      }
    >
      <ResetPasswordForm initialToken={search.token ?? ''} />
    </AuthLayout>
  );
}
