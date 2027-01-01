import { API_PREFIX } from '@stockflow/contracts';

export function resolveApiBaseUrl(): string {
  const rawBase = (import.meta.env.VITE_API_BASE_URL ?? '')
    .trim()
    .replace(/\/+$/, '');
  const prefix = API_PREFIX.startsWith('/') ? API_PREFIX : `/${API_PREFIX}`;
  const normalizedPrefix = prefix.replace(/\/+$/, '');

  if (!rawBase) {
    return normalizedPrefix;
  }

  if (rawBase.endsWith(normalizedPrefix)) {
    return rawBase;
  }

  return `${rawBase}${normalizedPrefix}`;
}
