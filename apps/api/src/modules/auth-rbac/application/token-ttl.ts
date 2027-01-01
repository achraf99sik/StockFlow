const DEFAULT_REFRESH_TTL_SECONDS = 30 * 24 * 60 * 60;
const DEFAULT_ACCESS_TTL_SECONDS = 15 * 60;

function ttlSeconds(name: string, fallback: number): number {
  const raw = process.env[name];
  if (!raw) return fallback;

  const parsed = Number(raw);
  if (!Number.isInteger(parsed) || parsed <= 0) {
    throw new Error(`${name} must be a positive integer`);
  }
  return parsed;
}

export function accessTtlSeconds(): number {
  return ttlSeconds('JWT_ACCESS_TTL_SECONDS', DEFAULT_ACCESS_TTL_SECONDS);
}

export function refreshTtlSeconds(): number {
  return ttlSeconds('JWT_REFRESH_TTL_SECONDS', DEFAULT_REFRESH_TTL_SECONDS);
}
