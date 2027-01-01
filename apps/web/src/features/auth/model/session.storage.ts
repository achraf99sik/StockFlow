import { OrganizationMembershipSchema, UUIDSchema } from '@stockflow/contracts';
import { z } from 'zod';
import type { SessionState } from './session.slice.js';

export const SESSION_STORAGE_KEY = 'stockflow.session';

const PersistedSessionSchema = z
  .object({
    accessToken: z.string().min(1),
    refreshToken: z.string().min(1).nullable(),
    activeOrgId: UUIDSchema.nullable(),
    memberships: z.array(OrganizationMembershipSchema).default([]),
  })
  .strict();

export function loadPersistedSession(): SessionState | undefined {
  if (typeof window === 'undefined') {
    return undefined;
  }

  try {
    const raw = window.localStorage.getItem(SESSION_STORAGE_KEY);
    if (!raw) return undefined;

    const parsed = PersistedSessionSchema.safeParse(JSON.parse(raw));
    if (!parsed.success) return undefined;

    return {
      accessToken: parsed.data.accessToken,
      refreshToken: parsed.data.refreshToken,
      activeOrgId: parsed.data.activeOrgId,
      memberships: parsed.data.memberships,
      status: 'authenticated',
    };
  } catch {
    return undefined;
  }
}

export function persistSession(state: SessionState): void {
  if (typeof window === 'undefined') {
    return;
  }

  try {
    if (state.status !== 'authenticated' || !state.accessToken) {
      window.localStorage.removeItem(SESSION_STORAGE_KEY);
      return;
    }

    window.localStorage.setItem(
      SESSION_STORAGE_KEY,
      JSON.stringify({
        accessToken: state.accessToken,
        refreshToken: state.refreshToken,
        activeOrgId: state.activeOrgId,
        memberships: state.memberships,
      }),
    );
  } catch {
    // Storage can be unavailable or full; the in-memory session still works.
  }
}
