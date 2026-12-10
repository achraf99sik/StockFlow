import { PrismaPg } from '@prisma/adapter-pg';
import { hash } from '@node-rs/argon2';
import { PrismaClient } from '../src/generated/prisma/client';

if (process.env.NODE_ENV === 'production') {
  throw new Error('Refusing to run the dev seed in production');
}

const connectionString = process.env.DATABASE_URL;
if (!connectionString) throw new Error('DATABASE_URL is not set');

const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString }) });

// ───────────────────────── Static data ─────────────────────────

const PERMISSIONS: Record<string, string> = {
  'product.read': 'View products',
  'product.write': 'Create and edit products',
  'warehouse.read': 'View warehouses',
  'warehouse.write': 'Create and edit warehouses',
  'stock.read': 'View balances and movements',
  'stock.receive': 'Post receipts',
  'stock.issue': 'Post issues',
  'stock.transfer': 'Post transfers',
  'stock.adjust': 'Post adjustments',
  'stock.reverse': 'Reverse movements',
  'inventory.read': 'View inventory counts',
  'inventory.manage': 'Create and run inventory counts',
  'inventory.approve': 'Approve inventory counts',
  'member.read': 'View members',
  'member.manage': 'Invite and manage members',
  'role.manage': 'Manage roles',
  'audit.read': 'View audit log',
  'sync.use': 'Use offline sync',
};

const ALL = Object.keys(PERMISSIONS);
const READS = ALL.filter((k) => k.endsWith('.read'));

const ROLES: Record<string, { name: string; description: string; permissions: string[] }> = {
  owner: { name: 'Owner', description: 'Full access', permissions: ALL },
  manager: {
    name: 'Manager',
    description: 'Everything except role management',
    permissions: ALL.filter((k) => k !== 'role.manage'),
  },
  storekeeper: {
    name: 'Storekeeper',
    description: 'Daily stock operations and counts',
    permissions: [
      'product.read',
      'warehouse.read',
      'stock.read',
      'stock.receive',
      'stock.issue',
      'stock.transfer',
      'inventory.read',
      'inventory.manage',
      'sync.use',
    ],
  },
  viewer: { name: 'Viewer', description: 'Read-only', permissions: READS },
};

const DEV_EMAIL = 'owner@stockflow.dev';
const DEV_PASSWORD = 'ChangeMe123!'; // dev only

const PRODUCTS = [
  { sku: 'WTR-500', name: 'Mineral Water 500ml', unit: 'PIECE', reorder: '50', barcode: '6111000000011', qty: '240' },
  { sku: 'RICE-5KG', name: 'Basmati Rice 5kg', unit: 'PIECE', reorder: '20', barcode: '6111000000028', qty: '60' },
  { sku: 'OIL-1L', name: 'Sunflower Oil 1L', unit: 'PIECE', reorder: '30', barcode: '6111000000035', qty: '120' },
  { sku: 'FLOUR-KG', name: 'Wheat Flour (bulk)', unit: 'KILOGRAM', reorder: '100', barcode: '6111000000042', qty: '500.500' },
  { sku: 'TEA-BOX', name: 'Green Tea Box x25', unit: 'BOX', reorder: '10', barcode: '6111000000059', qty: '35' },
] as const;

// ───────────────────────── Seed ─────────────────────────

async function main() {
  // 1. Global permissions
  const permissionIds = new Map<string, string>();
  for (const [key, description] of Object.entries(PERMISSIONS)) {
    const p = await prisma.permission.upsert({
      where: { key },
      update: { description },
      create: { key, description },
    });
    permissionIds.set(key, p.id);
  }

  // 2. Organization
  const org = await prisma.organization.upsert({
    where: { slug: 'demo' },
    update: {},
    create: { name: 'Demo Company', slug: 'demo' },
  });

  // 3. System roles and their permissions
  const roleIds = new Map<string, string>();
  for (const [key, def] of Object.entries(ROLES)) {
    const role = await prisma.role.upsert({
      where: { organizationId_key: { organizationId: org.id, key } },
      update: { name: def.name, description: def.description },
      create: {
        organizationId: org.id,
        key,
        name: def.name,
        description: def.description,
        isSystem: true,
      },
    });
    roleIds.set(key, role.id);

    for (const permKey of def.permissions) {
      const permissionId = permissionIds.get(permKey)!;
      await prisma.rolePermission.upsert({
        where: { roleId_permissionId: { roleId: role.id, permissionId } },
        update: {},
        create: { organizationId: org.id, roleId: role.id, permissionId },
      });
    }
  }

  // 4. Dev owner
  const user = await prisma.user.upsert({
    where: { email: DEV_EMAIL },
    update: {},
    create: {
      email: DEV_EMAIL,
      passwordHash: await hash(DEV_PASSWORD),
      firstName: 'Demo',
      lastName: 'Owner',
      emailVerifiedAt: new Date(),
    },
  });

  const member = await prisma.organizationMember.upsert({
    where: { organizationId_userId: { organizationId: org.id, userId: user.id } },
    update: {},
    create: { organizationId: org.id, userId: user.id, status: 'ACTIVE' },
  });

  const ownerRoleId = roleIds.get('owner')!;
  await prisma.memberRole.upsert({
    where: { memberId_roleId: { memberId: member.id, roleId: ownerRoleId } },
    update: {},
    create: { organizationId: org.id, memberId: member.id, roleId: ownerRoleId },
  });

  // 5. Warehouses (two, so transfers can be tested)
  const main = await prisma.warehouse.upsert({
    where: { organizationId_code: { organizationId: org.id, code: 'MAIN' } },
    update: {},
    create: { organizationId: org.id, code: 'MAIN', name: 'Main Warehouse' },
  });
  await prisma.warehouse.upsert({
    where: { organizationId_code: { organizationId: org.id, code: 'STORE' } },
    update: {},
    create: { organizationId: org.id, code: 'STORE', name: 'Store Front' },
  });

  // 6. Catalog
  const category = await prisma.category.upsert({
    where: { organizationId_name: { organizationId: org.id, name: 'Groceries' } },
    update: {},
    create: { organizationId: org.id, name: 'Groceries' },
  });

  const productIds = new Map<string, string>();
  for (const p of PRODUCTS) {
    const product = await prisma.product.upsert({
      where: { organizationId_sku: { organizationId: org.id, sku: p.sku } },
      update: {},
      create: {
        organizationId: org.id,
        categoryId: category.id,
        sku: p.sku,
        name: p.name,
        unit: p.unit,
        reorderLevel: p.reorder,
      },
    });
    productIds.set(p.sku, product.id);

    await prisma.productBarcode.upsert({
      where: { organizationId_barcode: { organizationId: org.id, barcode: p.barcode } },
      update: {},
      create: { organizationId: org.id, productId: product.id, barcode: p.barcode },
    });
  }

  // 7. Opening balances, posted through the ledger (not written straight to StockBalance)
  const idempotencyKey = 'seed:opening-balance:v1';
  const existing = await prisma.stockMovement.findUnique({
    where: { organizationId_idempotencyKey: { organizationId: org.id, idempotencyKey } },
  });

  if (existing) {
    console.log('Opening balances already posted, skipping');
  } else {
    await prisma.$transaction(async (tx) => {
      const movement = await tx.stockMovement.create({
        data: {
          organizationId: org.id,
          createdByMemberId: member.id,
          type: 'ADJUSTMENT',
          reasonCode: 'OPENING_BALANCE',
          reference: 'SEED',
          notes: 'Dev seed opening balances',
          idempotencyKey,
        },
      });

      for (const p of PRODUCTS) {
        const productId = productIds.get(p.sku)!;
        await tx.stockLedgerEntry.create({
          data: {
            organizationId: org.id,
            movementId: movement.id,
            productId,
            warehouseId: main.id,
            delta: p.qty,
            balanceAfter: p.qty,
          },
        });
        await tx.stockBalance.create({
          data: {
            organizationId: org.id,
            productId,
            warehouseId: main.id,
            quantity: p.qty,
            version: 1,
          },
        });
      }
    });
    console.log(`Posted opening balances for ${PRODUCTS.length} products in MAIN`);
  }

  console.log(`\nSeed complete.\n  org:   ${org.slug}\n  login: ${DEV_EMAIL} / ${DEV_PASSWORD}`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
