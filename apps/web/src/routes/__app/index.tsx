import { createFileRoute, Link } from '@tanstack/react-router';
import { useSelector } from 'react-redux';
import {
  selectActiveMembership,
  type SessionState,
} from '@auth/index.js';
import { visibleWorkspaceNavigation } from '../../app/navigation.js';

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
      <h1>Workspace</h1>
      {items.length === 0 ? (
        <p>Your membership does not grant access to any workspace modules.</p>
      ) : (
        <>
          <p>Choose a module to get started.</p>
          <ul>
            {items.map((item) => (
              <li key={item.to}>
                <Link to={item.to}>{item.label}</Link>
                <p>{item.description}</p>
              </li>
            ))}
          </ul>
        </>
      )}
    </main>
  );
}
