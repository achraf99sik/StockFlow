export const PERMISSION_CATALOG = [
  { key: 'org.read', description: 'View organization profile and settings' },
  {
    key: 'org.configure',
    description: 'Update organization settings and preferences',
  },
  {
    key: 'members.manage',
    description: 'Invite, suspend, or manage organization members',
  },
  {
    key: 'roles.manage',
    description: 'Create or assign roles and permissions',
  },
  {
    key: 'catalog.read',
    description: 'View products, categories, barcodes, and warehouses',
  },
  {
    key: 'catalog.write',
    description:
      'Create or update products, categories, barcodes, and warehouses',
  },
  {
    key: 'inventory.read',
    description: 'View stock balances and movement history',
  },
  {
    key: 'inventory.write',
    description: 'Record receipts, issues, transfers, and adjustments',
  },
  { key: 'inventory.reverse', description: 'Reverse posted stock movements' },
  {
    key: 'counting.read',
    description: 'View inventory count sessions and results',
  },
  {
    key: 'counting.write',
    description: 'Start sessions and record physical counts',
  },
  {
    key: 'counting.approve',
    description: 'Review differences and approve count adjustments',
  },
  {
    key: 'sync.read',
    description: 'Inspect sync status, conflicts, and cached data',
  },
  {
    key: 'sync.write',
    description: 'Push offline operations and retry failed syncs',
  },
  { key: 'reports.read', description: 'View dashboards and inventory reports' },
  { key: 'reports.export', description: 'Export inventory and audit reports' },
  { key: 'audit.read', description: 'View organization audit history' },
] as const;

export interface OrganizationSettingsFormValues {
  name: string;
  timezone: string;
  defaultCurrency: string;
  allowNegativeStock: boolean;
}
