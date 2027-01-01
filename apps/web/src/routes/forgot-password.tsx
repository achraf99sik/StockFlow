import { createFileRoute, Link } from '@tanstack/react-router';
import { ForgotPasswordForm } from '@auth/components/ForgotPasswordForm.js';
import { AuthLayout } from '@shared/ui/templates/AuthLayout.js';

export const Route = createFileRoute('/forgot-password')({
  component: ForgotPasswordPage,
});

function ForgotPasswordPage() {
  return (
    <AuthLayout
      title="Reset your password"
      description="Enter your account email and we will send instructions for resetting your password."
      footer={
        <p>
          <Link to="/login">Back to sign in</Link>
        </p>
      }
    >
      <ForgotPasswordForm />
    </AuthLayout>
  );
}
