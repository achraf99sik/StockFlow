const DATE_TAG = '__stockflow_cache_date__';

function encodeCacheValue(value: unknown): unknown {
  if (value instanceof Date) {
    return { [DATE_TAG]: value.toISOString() };
  }
  if (Array.isArray(value)) {
    return value.map(encodeCacheValue);
  }
  if (typeof value === 'object' && value !== null) {
    const encoded: Record<string, unknown> = {};
    for (const [key, nested] of Object.entries(value)) {
      if (nested !== undefined) {
        encoded[key] = encodeCacheValue(nested);
      }
    }
    return encoded;
  }
  return value;
}

export function serializeCacheValue(value: unknown): string {
  return JSON.stringify(encodeCacheValue(value));
}

export function deserializeCacheValue<T>(raw: string): T {
  return JSON.parse(raw, (_key, value: unknown) => {
    if (typeof value === 'object' && value !== null && !Array.isArray(value)) {
      const candidate = value as Record<string, unknown>;
      if (
        typeof candidate[DATE_TAG] === 'string' &&
        Object.keys(candidate).length === 1
      ) {
        return new Date(candidate[DATE_TAG] as string);
      }
    }
    return value;
  }) as T;
}
