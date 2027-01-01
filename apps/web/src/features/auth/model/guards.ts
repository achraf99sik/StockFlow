import { redirect } from '@tanstack/react-router';
import {
  selectAccessToken,
  selectActiveMembership,
  type SessionState,
} from './session.slice.js';

export function requireAuthenticated(
  session: SessionState,
  redirectTo: string,
): void {
  const token = selectAccessToken({ session });
  if (!token || session.status === 'expired') {
    throw redirect({
      to: '/login',
      search: { redirect: redirectTo },
    });
  }
}

export function requireActiveOrganization(
  session: SessionState,
  redirectTo: string,
): void {
  requireAuthenticated(session, redirectTo);

  if (!session.activeOrgId) {
    throw redirect({
      to: '/onboarding',
      search: { redirect: redirectTo },
    });
  }
}

export function redirectIfAuthenticated(
  session: SessionState,
  targetTo: '/dashboard' | '/onboarding' = '/dashboard',
): void {
  if (session.accessToken && session.status === 'authenticated') {
    throw redirect({
      to: session.activeOrgId ? targetTo : '/onboarding',
    });
  }
}

export function hasPermission(session: SessionState, permission: string): boolean {
  const membership = selectActiveMembership({ session });
  if (!membership) {
    // Sessions created before memberships were stored rely on server-side checks.
    return true;
  }
  return membership.permissions.includes(permission);
}

export function requirePermission(session: SessionState, permission: string): void {
  if (!hasPermission(session, permission)) {
    throw redirect({ to: '/dashboard' });
  }
}
