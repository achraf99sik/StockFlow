import { useNavigate } from '@tanstack/react-router';
import { LogOut } from 'lucide-react';
import { useSignOut } from '@auth/api/auth.queries.js';
import { Button, type ButtonVariant } from '@shared/ui/Button.js';

export function SignOutButton({
  className,
  variant = 'ghost',
}: {
  className?: string;
  variant?: ButtonVariant;
}) {
  const signOut = useSignOut();
  const navigate = useNavigate();

  return (
    <Button
      type="button"
      variant={variant}
      className={['w-full justify-start', className].filter(Boolean).join(' ')}
      onClick={() => {
        signOut();
        void navigate({ to: '/login' });
      }}
    >
      <LogOut aria-hidden="true" className="h-4 w-4" />
      Sign out
    </Button>
  );
}
