import { createFileRoute } from '@tanstack/react-router';
import { WorkspaceDashboard } from '@reporting/components/WorkspaceDashboard.js';

export const Route = createFileRoute('/__app/dashboard')({
  component: WorkspaceDashboard,
});
