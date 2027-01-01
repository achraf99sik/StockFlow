import { createFileRoute, Outlet } from '@tanstack/react-router';
import { requireActiveOrganization } from '@auth/model/guards.js';
import { WorkspaceShell } from '../app/WorkspaceShell.js';

export const Route = createFileRoute('/__app')({
  beforeLoad: ({ context, location }) => {
    requireActiveOrganization(context.store.getState().session, location.href);
  },
  component: AppLayout,
});

function AppLayout() {
  return (
    <WorkspaceShell>
      <Outlet />
    </WorkspaceShell>
  );
}
