import { createFileRoute, Link } from '@tanstack/react-router';
import { ForgotPasswordForm } from '@auth/index.js';

export const Route = createFileRoute('/forgot-password')({
  component: ForgotPasswordPage,
});

function ForgotPasswordPage() {
  return (
    <main>
      <h1>Reset your password</h1>
      <p>
        Enter your account email and we will send instructions for resetting
        your password.
      </p>
      <ForgotPasswordForm />
      <p>
        <Link to="/login">Back to sign in</Link>
      </p>
    </main>
  );
}
