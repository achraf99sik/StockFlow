import {
  defineRailway,
  postgres,
  project,
  redis,
  service,
} from 'railway/iac';

export default defineRailway(() => {
  const database = postgres('postgres', {
    volume: { backupSchedules: ['DAILY'] },
  });
  const cache = redis('redis');

  const app = service('app', {
    // Connect the GitHub repository in Railway, or add:
    // source: github('achraf99sik/StockFlow', { branch: 'main' }),
    build: {
      builder: 'DOCKERFILE',
      dockerfilePath: 'Dockerfile',
      watchPatterns: [
        'apps/**',
        'packages/**',
        'Dockerfile',
        '.dockerignore',
        'package.json',
        'pnpm-lock.yaml',
        'pnpm-workspace.yaml',
      ],
    },
    deploy: {
      startCommand: 'node dist/main.js',
      preDeployCommand: ['npm run release'],
      healthcheckPath: '/api/v1/health',
      healthcheckTimeout: 120,
      restartPolicyType: 'ON_FAILURE',
      restartPolicyMaxRetries: 5,
      drainingSeconds: 15,
    },
    env: {
      DATABASE_URL: database.env.DATABASE_URL,
      REDIS_URL: cache.env.REDIS_URL,
      CACHE_ENABLED: 'true',
      CACHE_AUTHZ_TTL_SECONDS: '60',
      CACHE_CATALOG_TTL_SECONDS: '120',
      CACHE_WAREHOUSE_STOCK_TTL_SECONDS: '30',
      CACHE_INVENTORY_TTL_SECONDS: '30',
      CACHE_REPORTING_TTL_SECONDS: '30',
      JWT_ACCESS_SECRET: { generator: '${{secret(64)}}', isSealed: true },
      JWT_REFRESH_SECRET: { generator: '${{secret(64)}}', isSealed: true },
      JWT_ISSUER: 'stockflow',
      JWT_AUDIENCE: 'stockflow-api',
      JWT_ACCESS_TTL_SECONDS: '900',
      JWT_REFRESH_TTL_SECONDS: '2592000',
    },
  });

  return project('stockflow', {
    variables: {
      ignore: ['RAILWAY_*', 'OBSERVE_*', 'PORT'],
    },
    resources: [app, database, cache],
  });
});
