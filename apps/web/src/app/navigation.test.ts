import { describe, expect, it } from 'vitest';
import {
  getHomeNavigationMode,
  visibleWorkspaceNavigation,
  workspaceNavigation,
} from './navigation.js';

describe('workspace navigation', () => {
  it('shows every module when membership permissions are unavailable', () => {
    expect(visibleWorkspaceNavigation(undefined)).toEqual(workspaceNavigation);
  });

  it('filters modules by permissions', () => {
    const items = visibleWorkspaceNavigation([
      'org.read',
      'catalog.read',
      'inventory.read',
      'counting.read',
      'sync.read',
    ]);

    expect(items.map((item) => item.label)).toEqual([
      'Catalog',
      'Stock',
      'Counts',
      'Sync',
      'Organization',
    ]);
  });

  it('returns no modules for a membership without module permissions', () => {
    expect(visibleWorkspaceNavigation(['audit.read'])).toEqual([]);
  });
});

describe('home navigation mode', () => {
  it('treats anonymous and expired sessions as signed out', () => {
    expect(
      getHomeNavigationMode({
        accessToken: null,
        activeOrgId: null,
        status: 'anonymous',
      }),
    ).toBe('anonymous');
    expect(
      getHomeNavigationMode({
        accessToken: 'token',
        activeOrgId: null,
        status: 'expired',
      }),
    ).toBe('anonymous');
  });

  it('sends authenticated members without an organization to onboarding', () => {
    expect(
      getHomeNavigationMode({
        accessToken: 'token',
        activeOrgId: null,
        status: 'authenticated',
      }),
    ).toBe('onboarding');
  });

  it('sends authenticated members with an active organization to the workspace', () => {
    expect(
      getHomeNavigationMode({
        accessToken: 'token',
        activeOrgId: 'organization-id',
        status: 'authenticated',
      }),
    ).toBe('workspace');
  });
});
