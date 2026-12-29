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
