import { hideUuidValues } from '@shared/lib/format.js';
import type { AuditLog } from '../api/reporting.queries.js';

export function formatReportDateTime(value: string | null | undefined): string {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleString();
}

export function auditActorLabel(
  log: Pick<AuditLog, 'memberId' | 'memberName'>,
): string {
  const name = log.memberName?.trim();
  if (name) return name;
  if (log.memberId) return 'Unknown member';
  return 'System';
}

export function formatAuditPayload(
  payload: Record<string, unknown> | null,
): string {
  if (!payload) return 'No data recorded.';
  return JSON.stringify(hideUuidValues(payload), null, 2);
}

export function reportStockStatusLabel(isLowStock: boolean): string {
  return isLowStock ? 'Low stock' : 'Normal';
}
