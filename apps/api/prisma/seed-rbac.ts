import 'dotenv/config';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '@prisma/types/client.js';
import {
  DEFAULT_ROLE_PERMISSIONS,
  DEFAULT_SYSTEM_ROLES,
  PERMISSION_CATALOG,
  type PermissionKey,
} from '../src/modules/auth-rbac/infrastructure/persistence/rbac-catalog.js';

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
