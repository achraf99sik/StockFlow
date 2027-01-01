import 'dotenv/config';
import { seedRbac } from '../src/prisma/seed-rbac.js';

seedRbac().catch((error: unknown) => {
  console.error(error);
  process.exit(1);
});
