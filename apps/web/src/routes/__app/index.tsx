import { createFileRoute, Link } from '@tanstack/react-router';
import { ArrowRight } from 'lucide-react';
import { useSelector } from 'react-redux';
import {
  selectActiveMembership,
  type SessionState,
} from '@auth/index.js';
import { PageHeader } from '@shared/ui/PageHeader.js';
import { visibleWorkspaceNavigation } from '../../app/navigation.js';
import { WorkspaceIcon } from '../../app/WorkspaceIcon.js';

export const Route = createFileRoute('/__app/')({
  component: HomePage,
});

function HomePage() {
  const permissions = useSelector(
    (state: { session: SessionState }) =>
      selectActiveMembership(state)?.permissions,
  );
  const items = visibleWorkspaceNavigation(permissions);

  return (
    <main>
      <PageHeader
        title="Workspace"
        description="Choose a module to get started."
      />
      {items.length === 0 ? (
        <section>
          <p>Your membership does not grant access to any workspace modules.</p>
        </section>
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {items.map((item) => (
            <li key={item.to}>
              <Link
                to={item.to}
                className="group flex h-full flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-5 text-slate-900 no-underline shadow-sm transition hover:-translate-y-0.5 hover:border-teal-300 hover:shadow-md"
              >
                <span className="flex items-center justify-between gap-3">
                  <span className="grid h-10 w-10 place-items-center rounded-xl bg-teal-50 text-teal-700">
                    <WorkspaceIcon route={item.to} className="h-5 w-5" />
                  </span>
                  <ArrowRight
                    aria-hidden="true"
                    className="h-4 w-4 text-slate-400 transition group-hover:translate-x-0.5 group-hover:text-teal-700"
                  />
                </span>
                <span className="space-y-1">
                  <strong className="block text-base font-semibold text-slate-950">
                    {item.label}
                  </strong>
                  <span className="block text-sm text-slate-600">
                    {item.description}
                  </span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
