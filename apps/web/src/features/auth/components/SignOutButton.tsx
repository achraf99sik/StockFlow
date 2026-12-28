import { useNavigate } from '@tanstack/react-router';
import { useSignOut } from '@auth/api/auth.queries.js';

export function SignOutButton() {
  const signOut = useSignOut();
  const navigate = useNavigate();

  return (
    <button
      type="button"
      onClick={() => {
        signOut();
        void navigate({ to: '/login' });
      }}
    >
      Sign out
    </button>
  );
}
