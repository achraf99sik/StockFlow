import { Link } from '@tanstack/react-router';
import { useSelector } from 'react-redux';
import {
  selectActiveMembership,
  type SessionState,
} from '@auth/index.js';
import { visibleWorkspaceNavigation } from './navigation.js';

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
    <nav aria-label="Workspace">
      <ul>
        {items.map((item) => (
          <li key={item.to}>
            <Link to={item.to} activeProps={{ 'aria-current': 'page' }}>
              {item.label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
