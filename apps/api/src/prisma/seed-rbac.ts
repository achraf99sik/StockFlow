import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../generated/prisma/client.js';
import {
  DEFAULT_SYSTEM_ROLES,
  PERMISSION_CATALOG,
} from '../modules/auth-rbac/infrastructure/persistence/rbac-catalog.js';

export async function seedRbac(
  connectionString = process.env.DATABASE_URL,
): Promise<void> {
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

const isEntrypoint =
  process.argv[1] !== undefined &&
  resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (isEntrypoint) {
  seedRbac().catch((error: unknown) => {
    console.error(error);
    process.exit(1);
  });
}
