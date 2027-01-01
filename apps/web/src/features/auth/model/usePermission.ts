import { useSelector } from 'react-redux';
import { hasPermission } from './guards.js';
import type { SessionState } from './session.slice.js';

export function useHasPermission(permission: string): boolean {
  return useSelector((state: { session: SessionState }) =>
    hasPermission(state.session, permission),
  );
}
