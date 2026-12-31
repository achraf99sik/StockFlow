export function formatDateTime(value: string): string {
  return new Date(value).toLocaleString();
}

export function formatFieldError(error: unknown): string {
  if (typeof error === 'string') return error;
  if (
    error &&
    typeof error === 'object' &&
    'message' in error &&
    typeof error.message === 'string'
  ) {
    return error.message;
  }
  return 'Invalid value';
}

const UUID_EXACT_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const UUID_GLOBAL_PATTERN =
  /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/gi;
const IDENTIFIER_KEY_PATTERN = /(^id$|Id$|_id$)/;

export function hideUuidValues(value: unknown): unknown {
  if (typeof value === 'string') {
    return value.replace(UUID_GLOBAL_PATTERN, '[hidden]');
  }
  if (Array.isArray(value)) {
    return value.map(hideUuidValues);
  }
  if (value && typeof value === 'object') {
    const result: Record<string, unknown> = {};
    for (const [key, entry] of Object.entries(value)) {
      if (
        typeof entry === 'string' &&
        UUID_EXACT_PATTERN.test(entry) &&
        IDENTIFIER_KEY_PATTERN.test(key)
      ) {
        continue;
      }
      result[key] = hideUuidValues(entry);
    }
    return result;
  }
  return value;
}
