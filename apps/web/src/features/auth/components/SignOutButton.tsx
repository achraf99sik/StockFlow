import { useNavigate } from '@tanstack/react-router';
import { LogOut } from 'lucide-react';
import { useSignOut } from '@auth/api/auth.queries.js';
import { Button } from '@shared/ui/Button.js';

export function SignOutButton() {
  const signOut = useSignOut();
  const navigate = useNavigate();

  return (
    <Button
      type="button"
      variant="ghost"
      className="w-full justify-start"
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
