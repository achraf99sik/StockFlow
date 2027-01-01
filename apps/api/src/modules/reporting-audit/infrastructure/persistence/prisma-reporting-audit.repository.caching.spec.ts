import { describe, expect, it, vi } from 'vitest';
import { Prisma } from '@prisma/types/client.js';
import { CACHE_NAMESPACES } from '@shared/cache/cache.config.js';
import { PrismaReportingAuditRepository } from './prisma-reporting-audit.repository.js';

describe('PrismaReportingAuditRepository caching', () => {
  it('caches dashboard results in the organization reporting scope', async () => {
    const cache = {
      getOrSet: vi.fn(
        async <T>(options: { loader: () => Promise<T> }): Promise<T> =>
          options.loader(),
      ),
    };
    const prisma = {
      product: { count: vi.fn(async () => 0) },
      warehouse: {
        count: vi.fn(async () => 0),
        findMany: vi.fn(async () => []),
      },
      stockBalance: {
        aggregate: vi.fn(async () => ({
          _sum: { quantity: new Prisma.Decimal(0) },
        })),
        findMany: vi.fn(async () => []),
        groupBy: vi.fn(async () => []),
      },
      stockMovement: { findMany: vi.fn(async () => []) },
    };
    const repository = new PrismaReportingAuditRepository(
      prisma as never,
      cache as never,
    );

    await repository.getDashboard({
      organizationId: 'organization-id',
      from: new Date('2026-01-01T00:00:00.000Z'),
      to: new Date('2026-01-31T23:59:59.000Z'),
    });

    expect(cache.getOrSet).toHaveBeenCalledWith(
      expect.objectContaining({
        key: expect.stringContaining('reporting:organization-id:dashboard:'),
        ttlSeconds: expect.any(Number),
        scope: {
          namespace: CACHE_NAMESPACES.REPORTING,
          organizationId: 'organization-id',
        },
      }),
    );
  });
});
