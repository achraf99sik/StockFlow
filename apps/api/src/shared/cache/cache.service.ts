import {
  Injectable,
  Logger,
  type OnModuleDestroy,
  type OnModuleInit,
} from '@nestjs/common';
import { Redis } from 'ioredis';
import type { CacheNamespace } from './cache.config.js';
import {
  deserializeCacheValue,
  serializeCacheValue,
} from './cache.serializer.js';

export interface CacheScope {
  namespace: CacheNamespace;
  organizationId: string;
}

export interface CacheGetOrSetOptions<T> {
  key: string;
  ttlSeconds: number;
  scope: CacheScope;
  loader: () => Promise<T>;
}

const KEY_PREFIX = 'stockflow:cache:v1:data:';
const VERSION_PREFIX = 'stockflow:cache:v1:version:';
const ERROR_LOG_INTERVAL_MS = 30_000;

@Injectable()
export class CacheService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(CacheService.name);
  private readonly inFlight = new Map<string, Promise<unknown>>();
  private client: Redis | null = null;
  private lastErrorLoggedAt = 0;

  onModuleInit(): void {
    const redisUrl = process.env.REDIS_URL?.trim();
    const cacheDisabled =
      process.env.CACHE_ENABLED?.trim().toLowerCase() === 'false';
    if (cacheDisabled || !redisUrl) {
      this.logger.log('Redis cache is disabled; continuing without caching.');
      return;
    }

    try {
      const client = new Redis(redisUrl, {
        lazyConnect: true,
        enableOfflineQueue: false,
        maxRetriesPerRequest: 1,
        connectTimeout: 3_000,
        retryStrategy: (attempt) => Math.min(attempt * 200, 2_000),
      });
      client.on('error', (error) => {
        this.logFailure('connection', error);
      });
      this.client = client;
      void client.connect().catch((error) => {
        this.logFailure('connection', error);
      });
    } catch (error) {
      this.logFailure('configuration', error);
    }
  }

  onModuleDestroy(): void {
    const client = this.client;
    this.client = null;
    this.inFlight.clear();
    client?.disconnect();
  }

  async getOrSet<T>(options: CacheGetOrSetOptions<T>): Promise<T> {
    const client = this.readyClient;
    if (!client) {
      return options.loader();
    }

    const scopeVersionKey = this.scopeVersionKey(options.scope);
    let version: string;
    try {
      version = (await client.get(scopeVersionKey)) ?? '0';
    } catch (error) {
      this.logFailure('read', error);
      return options.loader();
    }

    const key = this.dataKey(options.key, version);
    try {
      const cached = await client.get(key);
      if (cached !== null) {
        return deserializeCacheValue<T>(cached);
      }
    } catch (error) {
      this.logFailure('read', error);
    }

    const inFlightKey = `${options.scope.namespace}:${options.scope.organizationId}:${options.key}:v${version}`;
    const value = await this.loadOnce(inFlightKey, options.loader);
    const writeClient = this.readyClient;
    if (!writeClient) {
      return value;
    }

    try {
      const serialized = serializeCacheValue(value);
      const ttlSeconds = Math.max(1, Math.floor(options.ttlSeconds));
      await writeClient.set(key, serialized, 'EX', ttlSeconds);
    } catch (error) {
      this.logFailure('write', error);
    }

    return value;
  }

  async invalidateScope(
    namespace: CacheNamespace,
    organizationId: string,
  ): Promise<void> {
    const client = this.readyClient;
    if (!client) return;

    try {
      await client.incr(this.scopeVersionKey({ namespace, organizationId }));
    } catch (error) {
      this.logFailure('invalidation', error);
    }
  }

  private async loadOnce<T>(key: string, loader: () => Promise<T>): Promise<T> {
    const existing = this.inFlight.get(key);
    if (existing) {
      return existing as Promise<T>;
    }

    const pending = loader().finally(() => {
      if (this.inFlight.get(key) === pending) {
        this.inFlight.delete(key);
      }
    });
    this.inFlight.set(key, pending);
    return pending;
  }

  private get readyClient(): Redis | null {
    const client = this.client;
    return client?.status === 'ready' ? client : null;
  }

  private dataKey(key: string, version: string): string {
    return `${KEY_PREFIX}${key}:v${version}`;
  }

  private scopeVersionKey(scope: CacheScope): string {
    return `${VERSION_PREFIX}${scope.namespace}:${scope.organizationId}`;
  }

  private logFailure(operation: string, error: unknown): void {
    const now = Date.now();
    if (now - this.lastErrorLoggedAt < ERROR_LOG_INTERVAL_MS) return;
    this.lastErrorLoggedAt = now;
    this.logger.warn(
      `Redis cache ${operation} failed; continuing without cache: ${
        error instanceof Error ? error.message : String(error)
      }`,
    );
  }
}
