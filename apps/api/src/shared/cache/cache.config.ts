export const CACHE_NAMESPACES = {
  AUTHZ: 'authz',
  CATALOG: 'catalog',
  WAREHOUSE_STOCK: 'warehouse-stock',
  INVENTORY: 'inventory',
  REPORTING: 'reporting',
} as const;

export type CacheNamespace =
  (typeof CACHE_NAMESPACES)[keyof typeof CACHE_NAMESPACES];

function readPositiveInteger(name: string, fallback: number): number {
  const raw = process.env[name];
  if (!raw) return fallback;

  const parsed = Number.parseInt(raw, 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
}

export const cacheTtl = {
  authz: () => readPositiveInteger('CACHE_AUTHZ_TTL_SECONDS', 60),
  catalog: () => readPositiveInteger('CACHE_CATALOG_TTL_SECONDS', 120),
  warehouseStock: () =>
    readPositiveInteger('CACHE_WAREHOUSE_STOCK_TTL_SECONDS', 30),
  inventory: () => readPositiveInteger('CACHE_INVENTORY_TTL_SECONDS', 30),
  reporting: () => readPositiveInteger('CACHE_REPORTING_TTL_SECONDS', 30),
};
