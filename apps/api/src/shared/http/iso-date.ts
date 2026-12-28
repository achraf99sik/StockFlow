export function parseOptionalIsoDate(
  value: string | undefined,
): Date | undefined {
  return value === undefined ? undefined : new Date(value);
}
