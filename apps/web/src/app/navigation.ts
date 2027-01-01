import type { SessionState } from '@auth/model/session.slice.js';

export type WorkspaceRoute =
  | '/catalog'
  | '/stock'
  | '/counts'
  | '/sync'
  | '/reports'
  | '/organization';

export type WorkspacePermission =
  | 'org.read'
  | 'catalog.read'
  | 'inventory.read'
  | 'counting.read'
  | 'sync.read'
  | 'reports.read';

export interface WorkspaceNavigationItem {
  label: string;
  description: string;
  to: WorkspaceRoute;
  permission: WorkspacePermission;
}

export const workspaceNavigation: readonly WorkspaceNavigationItem[] = [
  {
    label: 'Catalog',
    description: 'Manage products, categories, barcodes, and warehouses.',
    to: '/catalog',
    permission: 'catalog.read',
  },
  {
    label: 'Stock',
    description: 'Record stock movements and review balances and history.',
    to: '/stock',
    permission: 'inventory.read',
  },
  {
    label: 'Counts',
    description: 'Run inventory counts, review differences, and approve adjustments.',
    to: '/counts',
    permission: 'counting.read',
  },
  {
    label: 'Sync',
    description: 'Inspect synchronization status, conflicts, and cached data.',
    to: '/sync',
    permission: 'sync.read',
  },
  {
    label: 'Reports',
    description: 'View dashboards, inventory reports, and audit history.',
    to: '/reports',
    permission: 'reports.read',
  },
  {
    label: 'Organization',
    description: 'Configure organization settings, roles, and member access.',
    to: '/organization',
    permission: 'org.read',
  },
];

export function visibleWorkspaceNavigation(
  permissions: readonly string[] | undefined,
): readonly WorkspaceNavigationItem[] {
  if (!permissions) {
    return workspaceNavigation;
  }
  return workspaceNavigation.filter((item) =>
    permissions.includes(item.permission),
  );
}

export type HomeNavigationMode = 'anonymous' | 'onboarding' | 'workspace';

export function getHomeNavigationMode(
  session: Pick<SessionState, 'accessToken' | 'activeOrgId' | 'status'>,
): HomeNavigationMode {
  if (session.status !== 'authenticated' || !session.accessToken) {
    return 'anonymous';
  }
  return session.activeOrgId ? 'workspace' : 'onboarding';
}
