export type QueryPrimitive = string | number | boolean;
export type QueryValue = QueryPrimitive | readonly QueryPrimitive[] | null | undefined;

export function buildQueryString(query?: Record<string, QueryValue>): string {
  if (!query) return '';

  const params = new URLSearchParams();
  const keys = Object.keys(query).sort();

  for (const key of keys) {
    const value = query[key];
    if (value === undefined || value === null) continue;

    if (Array.isArray(value)) {
      for (const item of value) {
        if (item === undefined || item === null) continue;
        params.append(key, String(item));
      }
      continue;
    }

    params.set(key, String(value));
  }

  const serialized = params.toString();
  return serialized ? `?${serialized}` : '';
}
