import { z } from 'zod';
import type {
  CancelInventoryCountBody,
  CountingAttempt,
  CountingSession,
  CountingStatus,
  RecordPhysicalQuantitiesBody,
  StartInventoryCountBody,
} from '../api/counting.queries.js';

export type CountingItem = CountingSession['items'][number];

const COUNTING_STATUS_LABELS: Record<CountingStatus, string> = {
  DRAFT: 'Draft',
  IN_PROGRESS: 'In progress',
  COMPLETED: 'Completed',
  CANCELLED: 'Cancelled',
};

export function countingStatusLabel(status: CountingStatus): string {
  return COUNTING_STATUS_LABELS[status] ?? status;
}

export function formatCountDateTime(value: string | null | undefined): string {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleString();
}

function parseDecimal(value: string): {
  negative: boolean;
  scaled: bigint;
  scale: number;
} | null {
  const match = /^([+-])?(\d+)(?:\.(\d+))?$/.exec(value.trim());
  if (!match) return null;
  const fraction = match[3] ?? '';
  const digits = `${match[2]}${fraction}`;
  const scaled = BigInt(digits);
  return {
    negative: match[1] === '-',
    scaled: match[1] === '-' ? -scaled : scaled,
    scale: fraction.length,
  };
}

export function decimalDifference(
  minuend: string,
  subtrahend: string,
): string | null {
  const left = parseDecimal(minuend);
  const right = parseDecimal(subtrahend);
  if (!left || !right) return null;

  const scale = Math.max(left.scale, right.scale);
  const leftScaled =
    left.scaled * 10n ** BigInt(scale - left.scale);
  const rightScaled =
    right.scaled * 10n ** BigInt(scale - right.scale);
  const difference = leftScaled - rightScaled;

  if (difference === 0n) return '0';

  const negative = difference < 0n;
  const absolute = negative ? -difference : difference;
  const factor = 10n ** BigInt(scale);
  const integerPart = absolute / factor;
  const fractionPart = (absolute % factor)
    .toString()
    .padStart(scale, '0')
    .replace(/0+$/, '');
  const sign = negative ? '-' : '';

  return fractionPart
    ? `${sign}${integerPart.toString()}.${fractionPart}`
    : `${sign}${integerPart.toString()}`;
}

export function formatSignedDecimal(value: string): string {
  const numeric = Number(value);
  if (!Number.isFinite(numeric)) return value;
  if (numeric === 0) return '0';
  return numeric > 0 ? `+${value}` : value;
}

export function latestAcceptedAttempt(
  item: CountingItem,
): CountingAttempt | undefined {
  return item.attempts.find((attempt) => attempt.isAccepted);
}

export function itemCountedQuantity(item: CountingItem): string | null {
  return latestAcceptedAttempt(item)?.countedQuantity ?? null;
}

export function itemDifference(item: CountingItem): string | null {
  const counted = itemCountedQuantity(item);
  if (counted === null) return null;
  return decimalDifference(counted, item.snapshotQuantity);
}

export interface CountSessionSummary {
  recordedItems: number;
  totalItems: number;
  varianceCount: number;
}

export function summarizeCountSession(
  session: CountingSession,
): CountSessionSummary {
  let recordedItems = 0;
  let varianceCount = 0;
  for (const item of session.items) {
    const difference = itemDifference(item);
    if (difference === null) continue;
    recordedItems += 1;
    if (difference !== '0') varianceCount += 1;
  }
  return {
    recordedItems,
    totalItems: session.items.length,
    varianceCount,
  };
}

export function applyAcceptedAttemptToSession(
  session: CountingSession,
  attempt: CountingAttempt,
): CountingSession {
  return {
    ...session,
    updatedAt: attempt.countedAt,
    items: session.items.map((item) => {
      if (item.id !== attempt.inventoryItemId) return item;
      return {
        ...item,
        attempts: [
          ...item.attempts.map((existing) =>
            existing.isAccepted
              ? { ...existing, isAccepted: false }
              : existing,
          ),
          attempt,
        ],
      };
    }),
  };
}

export const StartInventoryCountFormSchema = z.object({
  warehouseId: z.string().min(1, 'Warehouse is required.'),
  name: z
    .string()
    .trim()
    .min(1, 'Count name is required.')
    .max(200, 'Count name must be 200 characters or fewer.'),
});
export type StartInventoryCountFormValues = z.infer<
  typeof StartInventoryCountFormSchema
>;

export const RecordPhysicalQuantityFormSchema = z.object({
  countedQuantity: z
    .string()
    .trim()
    .min(1, 'Counted quantity is required.')
    .refine(
      (value) =>
        value === '' ||
        (Number.isFinite(Number(value)) && Number(value) >= 0),
      'Counted quantity must be zero or greater.',
    ),
  notes: z
    .string()
    .trim()
    .max(2000, 'Notes must be 2,000 characters or fewer.'),
});
export type RecordPhysicalQuantityFormValues = z.infer<
  typeof RecordPhysicalQuantityFormSchema
>;

export const CancelInventoryCountFormSchema = z.object({
  reason: z
    .string()
    .trim()
    .max(2000, 'Reason must be 2,000 characters or fewer.'),
});
export type CancelInventoryCountFormValues = z.infer<
  typeof CancelInventoryCountFormSchema
>;

export function buildStartInventoryCountBody(
  values: StartInventoryCountFormValues,
): StartInventoryCountBody {
  return {
    warehouseId: values.warehouseId,
    name: values.name.trim(),
  };
}

export function buildRecordPhysicalQuantitiesBody(
  itemId: string,
  values: RecordPhysicalQuantityFormValues,
): RecordPhysicalQuantitiesBody {
  const notes = values.notes.trim();
  return {
    itemId,
    countedQuantity: Number(values.countedQuantity),
    ...(notes ? { notes } : {}),
  };
}

export function buildCancelInventoryCountBody(
  values: CancelInventoryCountFormValues,
): CancelInventoryCountBody {
  const reason = values.reason.trim();
  return reason ? { reason } : {};
}
