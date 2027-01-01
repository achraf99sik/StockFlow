import { PERMISSION_CATALOG, type PermissionKey } from '@stockflow/contracts';

export { PERMISSION_CATALOG, type PermissionKey };

export const DEFAULT_SYSTEM_ROLES = [
  { key: 'OWNER', name: 'Owner', description: 'Full organization control' },
  {
    key: 'ADMIN',
    name: 'Administrator',
    description: 'Administrative access across modules',
  },
  {
    key: 'MANAGER',
    name: 'Warehouse Manager',
    description: 'Manages catalog, stock, and counts',
  },
  {
    key: 'OPERATOR',
    name: 'Warehouse Operator',
    description: 'Executes movements, counts, and sync',
  },
  {
    key: 'VIEWER',
    name: 'Viewer',
    description: 'Read-only access to reports and stock',
  },
] as const;

export type SystemRoleKey = (typeof DEFAULT_SYSTEM_ROLES)[number]['key'];

const ALL_KEYS = PERMISSION_CATALOG.map((permission) => permission.key);

export const DEFAULT_ROLE_PERMISSIONS: Record<
  SystemRoleKey,
  readonly PermissionKey[]
> = {
  OWNER: ALL_KEYS,
  ADMIN: ALL_KEYS,
  MANAGER: [
    'org.read',
    'catalog.read',
    'catalog.write',
    'inventory.read',
    'inventory.write',
    'counting.read',
    'counting.write',
    'counting.approve',
    'sync.read',
    'sync.write',
    'reports.read',
    'reports.export',
  ],
  OPERATOR: [
    'org.read',
    'catalog.read',
    'inventory.read',
    'inventory.write',
    'counting.read',
    'counting.write',
    'sync.read',
    'sync.write',
  ],
  VIEWER: [
    'org.read',
    'catalog.read',
    'inventory.read',
    'counting.read',
    'sync.read',
    'reports.read',
  ],
};
