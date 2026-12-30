import { Link } from '@tanstack/react-router';
import { useSelector } from 'react-redux';
import {
  selectActiveMembership,
  type SessionState,
} from '@auth/index.js';
import { visibleWorkspaceNavigation } from './navigation.js';
import { WorkspaceIcon } from './WorkspaceIcon.js';

export function WorkspaceNavigation() {
  const permissions = useSelector(
    (state: { session: SessionState }) =>
      selectActiveMembership(state)?.permissions,
  );
  const items = visibleWorkspaceNavigation(permissions);

  if (items.length === 0) {
    return null;
  }

  return (
    <nav aria-label="Workspace" className="flex-1">
      <p className="hidden px-3 pb-2 text-[11px] font-semibold uppercase tracking-wider text-slate-400 lg:block">
        Workspace
      </p>
      <ul className="grid grid-cols-2 gap-1 sm:grid-cols-3 lg:grid-cols-1">
        {items.map((item) => (
          <li key={item.to}>
            <Link
              to={item.to}
              activeProps={{ 'aria-current': 'page' }}
              className="flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-slate-600 transition hover:bg-slate-100 hover:text-slate-900 data-[status=active]:bg-teal-50 data-[status=active]:text-teal-800"
            >
              <WorkspaceIcon route={item.to} className="h-4 w-4 shrink-0" />
              {item.label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
