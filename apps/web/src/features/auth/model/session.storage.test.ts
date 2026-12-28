import { afterEach, describe, expect, it } from 'vitest';
import {
  loadPersistedSession,
  persistSession,
  SESSION_STORAGE_KEY,
} from './session.storage.js';

const session = {
  accessToken: 'access-token',
  refreshToken: 'refresh-token',
  activeOrgId: '0190f1b2-0000-7000-8000-000000000001',
  status: 'authenticated' as const,
};

afterEach(() => {
  window.localStorage.clear();
});

describe('session storage', () => {
  it('persists and restores an authenticated session', () => {
    persistSession(session);

    expect(loadPersistedSession()).toEqual(session);
  });

  it('clears the stored session when the user is no longer authenticated', () => {
    persistSession(session);
    persistSession({
      accessToken: null,
      refreshToken: null,
      activeOrgId: null,
      status: 'expired',
    });

    expect(loadPersistedSession()).toBeUndefined();
    expect(window.localStorage.getItem(SESSION_STORAGE_KEY)).toBeNull();
  });

  it('ignores malformed stored data', () => {
    window.localStorage.setItem(SESSION_STORAGE_KEY, 'not-json');

    expect(loadPersistedSession()).toBeUndefined();
  });
});
