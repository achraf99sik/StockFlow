export function isValidDate(value: Date | undefined): value is Date {
  return value === undefined || !Number.isNaN(value.getTime());
}

export function hasAtMostDecimals(value: number, scale: number): boolean {
  if (!Number.isFinite(value)) return false;
  const factor = 10 ** scale;
  return Math.abs(value * factor - Math.round(value * factor)) < 1e-9;
}

export function isValidDecimalString(
  value: string,
  scale: number,
): boolean {
  const match = /^-?\d+(?:\.(\d+))?$/.exec(value.trim());
  if (!match) return false;
  const fractional = match[1];
  return fractional === undefined || fractional.length <= scale;
}

export function negateDecimalString(value: string): string {
  const normalized = value.trim();
  if (normalized.startsWith('-')) return normalized.slice(1);
  if (normalized.startsWith('+')) return `-${normalized.slice(1)}`;
  return `-${normalized}`;
}
