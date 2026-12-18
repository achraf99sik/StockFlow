import 'dotenv/config';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '@prisma/types/client.js';

export const PERMISSION_CATALOG = [
  { key: 'org.read', description: 'View organization profile and settings' },
  { key: 'org.configure', description: 'Update organization settings and preferences' },
  { key: 'members.manage', description: 'Invite, suspend, or manage organization members' },
  { key: 'roles.manage', description: 'Create or assign roles and permissions' },
  { key: 'catalog.read', description: 'View products, categories, barcodes, and warehouses' },
  { key: 'catalog.write', description: 'Create or update products, categories, barcodes, and warehouses' },
  { key: 'inventory.read', description: 'View stock balances and movement history' },
  { key: 'inventory.write', description: 'Record receipts, issues, transfers, and adjustments' },
  { key: 'inventory.reverse', description: 'Reverse posted stock movements' },
  { key: 'counting.read', description: 'View inventory count sessions and results' },
  { key: 'counting.write', description: 'Start sessions and record physical counts' },
  { key: 'counting.approve', description: 'Review differences and approve count adjustments' },
  { key: 'sync.read', description: 'Inspect sync status, conflicts, and cached data' },
  { key: 'sync.write', description: 'Push offline operations and retry failed syncs' },
  { key: 'reports.read', description: 'View dashboards and inventory reports' },
  { key: 'reports.export', description: 'Export inventory and audit reports' },
  { key: 'audit.read', description: 'View organization audit history' },
] as const;

export type PermissionKey = (typeof PERMISSION_CATALOG)[number]['key'];

export const DEFAULT_SYSTEM_ROLES = [
  { key: 'OWNER', name: 'Owner', description: 'Full organization control' },
  { key: 'ADMIN', name: 'Administrator', description: 'Administrative access across modules' },
  { key: 'MANAGER', name: 'Warehouse Manager', description: 'Manages catalog, stock, and counts' },
  { key: 'OPERATOR', name: 'Warehouse Operator', description: 'Executes movements, counts, and sync' },
  { key: 'VIEWER', name: 'Viewer', description: 'Read-only access to reports and stock' },
] as const;

export type SystemRoleKey = (typeof DEFAULT_SYSTEM_ROLES)[number]['key'];

const ALL_KEYS = PERMISSION_CATALOG.map((p) => p.key) as readonly PermissionKey[];

export const DEFAULT_ROLE_PERMISSIONS: Record<SystemRoleKey, readonly PermissionKey[]> = {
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

async function main() {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error('DATABASE_URL is required');
  }

  const adapter = new PrismaPg({ connectionString });
  const prisma = new PrismaClient({ adapter });

  try {
    await prisma.$transaction(
      PERMISSION_CATALOG.map((perm) =>
        prisma.permission.upsert({
          where: { key: perm.key },
          update: { description: perm.description },
          create: { key: perm.key, description: perm.description },
        }),
      ),
    );

    console.log(
      `Seeded ${PERMISSION_CATALOG.length} global permissions; ${DEFAULT_SYSTEM_ROLES.length} system role templates ready.`,
    );
  } finally {
    await prisma.$disconnect();
  }
}

if (import.meta.url === `file://${process.argv[1]}`) {
  main().catch((err) => {
    console.error(err);
    process.exit(1);
  });
}