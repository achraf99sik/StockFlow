import { Link } from '@tanstack/react-router';
import { useSelector } from 'react-redux';
import { Building2, Gauge } from 'lucide-react';
import { selectActiveMembership, type SessionState } from '@auth/model/session.slice.js';
import { visibleWorkspaceNavigation } from './navigation.js';
import { WorkspaceIcon } from './WorkspaceIcon.js';

const linkClass =
  'group flex min-h-11 items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold text-white/75 no-underline transition duration-150 hover:bg-white/10 hover:text-white hover:no-underline data-[status=active]:bg-white/90 data-[status=active]:text-brand-800 data-[status=active]:shadow-[inset_0_1px_0_rgb(255_255_255/0.9),0_16px_32px_-20px_rgb(0_0_0/0.7)] data-[status=active]:backdrop-blur-xl';

const iconWrapClass =
  'grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-white/10 text-white/80 transition group-data-[status=active]:bg-brand-700 group-data-[status=active]:text-white';

export function WorkspaceNavigation() {
  const permissions = useSelector(
    (state: { session: SessionState }) =>
      selectActiveMembership(state)?.permissions,
  );
  const items = visibleWorkspaceNavigation(permissions);

  return (
    <nav aria-label="Workspace" className="flex-1">
      <ul className="mb-5 space-y-1">
        <li>
          <Link
            to="/dashboard"
            activeOptions={{ exact: true }}
            activeProps={{ 'aria-current': 'page' }}
            className={linkClass}
          >
            <span className={iconWrapClass}>
              <Gauge aria-hidden="true" className="h-4 w-4" />
            </span>
            <span className="min-w-0 leading-snug">Dashboard</span>
          </Link>
        </li>
      </ul>

      {items.length > 0 && (
        <>
          <p className="hidden px-3 pb-2 text-[0.625rem] font-bold uppercase tracking-[0.2em] text-white/45 lg:block">
            Workspace
          </p>
          <ul className="grid grid-cols-2 gap-1.5 lg:grid-cols-1 lg:gap-1">
            {items.map((item) => (
              <li key={item.to}>
                <Link
                  to={item.to}
                  activeProps={{ 'aria-current': 'page' }}
                  className={linkClass}
                >
                  <span className={iconWrapClass}>
                    <WorkspaceIcon route={item.to} className="h-4 w-4" />
                  </span>
                  <span className="min-w-0 leading-snug">{item.label}</span>
                </Link>
              </li>
            ))}
          </ul>
        </>
      )}

      <div className="mt-5 border-t border-white/10 pt-4">
        <Link
          to="/organizations/new"
          activeProps={{ 'aria-current': 'page' }}
          className={linkClass}
        >
          <span className="grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-brand-500 text-white shadow-[0_8px_18px_-10px_rgb(0_0_0/0.5)]">
            <Building2 aria-hidden="true" className="h-4 w-4" />
          </span>
          Create organization
        </Link>
      </div>
    </nav>
  );
}
