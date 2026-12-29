import { describe, expect, it } from 'vitest';
import {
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
