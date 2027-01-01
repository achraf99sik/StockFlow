import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const { redisState, redisClient, RedisMock } = vi.hoisted(() => {
  const data = new Map<string, string>();
  const client = {
    status: 'ready',
    on: () => client,
    connect: async () => undefined,
    disconnect: () => undefined,
    get: async (key: string) => data.get(key) ?? null,
    set: async (key: string, value: string) => {
      data.set(key, value);
      return 'OK';
    },
    incr: async (key: string) => {
      const next = Number(data.get(key) ?? 0) + 1;
      data.set(key, String(next));
      return next;
    },
  };
  return {
    redisState: data,
    redisClient: client,
    RedisMock: vi.fn(function () {
      return client;
    }),
  };
});

vi.mock('ioredis', () => ({ Redis: RedisMock }));

import { CACHE_NAMESPACES, cacheTtl } from './cache.config.js';
import { CacheService } from './cache.service.js';

const originalRedisUrl = process.env.REDIS_URL;
const originalCacheEnabled = process.env.CACHE_ENABLED;

describe('CacheService', () => {
  beforeEach(() => {
    redisState.clear();
    RedisMock.mockClear();
    redisClient.status = 'ready';
    process.env.REDIS_URL = 'redis://localhost:6380';
    delete process.env.CACHE_ENABLED;
  });

  afterEach(() => {
    if (originalRedisUrl === undefined) {
      delete process.env.REDIS_URL;
    } else {
      process.env.REDIS_URL = originalRedisUrl;
    }
    if (originalCacheEnabled === undefined) {
      delete process.env.CACHE_ENABLED;
    } else {
      process.env.CACHE_ENABLED = originalCacheEnabled;
    }
  });

  it('caches loader results and revives serialized dates', async () => {
    const service = new CacheService();
    service.onModuleInit();
    const loader = vi.fn(async () => ({
      items: [
        {
          id: 'movement-id',
          occurredAt: new Date('2026-01-01T00:00:00.000Z'),
        },
      ],
    }));
    const options = {
      key: 'inventory:organization-id:movements:test',
      ttlSeconds: 30,
      scope: {
        namespace: CACHE_NAMESPACES.INVENTORY,
        organizationId: 'organization-id',
      },
      loader,
    };

    const first = await service.getOrSet(options);
    const second = await service.getOrSet(options);

    expect(loader).toHaveBeenCalledTimes(1);
    expect(first.items[0].occurredAt).toBeInstanceOf(Date);
    expect(second.items[0].occurredAt).toBeInstanceOf(Date);
    expect(second.items[0].occurredAt.toISOString()).toBe(
      '2026-01-01T00:00:00.000Z',
    );
    service.onModuleDestroy();
  });

  it('reads fresh data after a namespace invalidation', async () => {
    const service = new CacheService();
    service.onModuleInit();
    const scope = {
      namespace: CACHE_NAMESPACES.CATALOG,
      organizationId: 'organization-id',
    };
    let value = 1;
    const loader = vi.fn(async () => value);
    const options = {
      key: 'catalog:organization-id:categories',
      ttlSeconds: 30,
      scope,
      loader,
    };

    await expect(service.getOrSet(options)).resolves.toBe(1);
    await service.invalidateScope(scope.namespace, scope.organizationId);
    value = 2;
    await expect(service.getOrSet(options)).resolves.toBe(2);
    expect(loader).toHaveBeenCalledTimes(2);
    service.onModuleDestroy();
  });

  it('bypasses Redis when caching is disabled or not configured', async () => {
    delete process.env.REDIS_URL;
    const service = new CacheService();
    service.onModuleInit();
    const loader = vi.fn(async () => 'fresh');

    await expect(
      service.getOrSet({
        key: 'catalog:organization-id:categories',
        ttlSeconds: 30,
        scope: {
          namespace: CACHE_NAMESPACES.CATALOG,
          organizationId: 'organization-id',
        },
        loader,
      }),
    ).resolves.toBe('fresh');
    await expect(
      service.getOrSet({
        key: 'catalog:organization-id:categories',
        ttlSeconds: 30,
        scope: {
          namespace: CACHE_NAMESPACES.CATALOG,
          organizationId: 'organization-id',
        },
        loader,
      }),
    ).resolves.toBe('fresh');
    expect(loader).toHaveBeenCalledTimes(2);
    expect(RedisMock).not.toHaveBeenCalled();
  });

  it('deduplicates concurrent loads for the same cache key', async () => {
    const service = new CacheService();
    service.onModuleInit();
    let release!: (value: string) => void;
    let markStarted!: () => void;
    const started = new Promise<void>((resolve) => {
      markStarted = resolve;
    });
    const loader = vi.fn(
      () =>
        new Promise<string>((resolve) => {
          release = resolve;
          markStarted();
        }),
    );
    const options = {
      key: 'catalog:organization-id:categories',
      ttlSeconds: 30,
      scope: {
        namespace: CACHE_NAMESPACES.CATALOG,
        organizationId: 'organization-id',
      },
      loader,
    };

    const first = service.getOrSet(options);
    await started;
    const second = service.getOrSet(options);
    await new Promise((resolve) => setTimeout(resolve, 0));
    release('shared');
    await expect(Promise.all([first, second])).resolves.toEqual([
      'shared',
      'shared',
    ]);
    expect(loader).toHaveBeenCalledTimes(1);
    service.onModuleDestroy();
  });

  it('does not reuse an in-flight load across a namespace invalidation', async () => {
    const service = new CacheService();
    service.onModuleInit();
    let releaseFirst!: (value: string) => void;
    let markFirstStarted!: () => void;
    const firstStarted = new Promise<void>((resolve) => {
      markFirstStarted = resolve;
    });
    let calls = 0;
    const loader = vi.fn(() => {
      calls += 1;
      if (calls === 1) {
        return new Promise<string>((resolve) => {
          releaseFirst = resolve;
          markFirstStarted();
        });
      }
      return Promise.resolve('fresh');
    });
    const scope = {
      namespace: CACHE_NAMESPACES.CATALOG,
      organizationId: 'organization-id',
    };
    const options = {
      key: 'catalog:organization-id:categories',
      ttlSeconds: 30,
      scope,
      loader,
    };

    const first = service.getOrSet(options);
    await firstStarted;
    await service.invalidateScope(scope.namespace, scope.organizationId);
    await expect(service.getOrSet(options)).resolves.toBe('fresh');
    releaseFirst('stale');
    await expect(first).resolves.toBe('stale');
    await expect(service.getOrSet(options)).resolves.toBe('fresh');
    expect(loader).toHaveBeenCalledTimes(2);
    service.onModuleDestroy();
  });

  it('falls back to the loader when Redis commands fail', async () => {
    const service = new CacheService();
    service.onModuleInit();
    const originalGet = redisClient.get;
    redisClient.get = async () => {
      throw new Error('redis unavailable');
    };
    try {
      const loader = vi.fn(async () => 'fresh');
      await expect(
        service.getOrSet({
          key: 'catalog:organization-id:categories',
          ttlSeconds: 30,
          scope: {
            namespace: CACHE_NAMESPACES.CATALOG,
            organizationId: 'organization-id',
          },
          loader,
        }),
      ).resolves.toBe('fresh');
      expect(loader).toHaveBeenCalledTimes(1);
    } finally {
      redisClient.get = originalGet;
      service.onModuleDestroy();
    }
  });

  it('uses positive cache TTL defaults', () => {
    expect(cacheTtl.authz()).toBeGreaterThan(0);
    expect(cacheTtl.catalog()).toBeGreaterThan(0);
    expect(cacheTtl.warehouseStock()).toBeGreaterThan(0);
    expect(cacheTtl.inventory()).toBeGreaterThan(0);
    expect(cacheTtl.reporting()).toBeGreaterThan(0);
  });
});
