import { z } from 'zod';
import type {
  AdjustStockBody,
  AdjustmentReason,
  RecordIssueBody,
  RecordReceiptBody,
  ReverseStockMovementBody,
  StockMovementType,
  TransferStockBody,
} from '../api/inventory.queries.js';

export const ADJUSTMENT_REASON_OPTIONS: ReadonlyArray<{
  value: AdjustmentReason;
  label: string;
}> = [
  { value: 'DAMAGED', label: 'Damaged' },
  { value: 'LOST', label: 'Lost' },
  { value: 'FOUND', label: 'Found' },
  { value: 'CORRECTION', label: 'Correction' },
  { value: 'OPENING_BALANCE', label: 'Opening balance' },
  { value: 'OTHER', label: 'Other' },
];

export const MOVEMENT_TYPE_OPTIONS: ReadonlyArray<{
  value: StockMovementType;
  label: string;
}> = [
  { value: 'RECEIPT', label: 'Receipt' },
  { value: 'ISSUE', label: 'Issue' },
  { value: 'TRANSFER', label: 'Transfer' },
  { value: 'ADJUSTMENT', label: 'Adjustment' },
  { value: 'COUNT_ADJUSTMENT', label: 'Count adjustment' },
];

export function movementTypeLabel(type: StockMovementType): string {
  return (
    MOVEMENT_TYPE_OPTIONS.find((option) => option.value === type)?.label ??
    type
  );
}

export function adjustmentReasonLabel(reason: AdjustmentReason): string {
  return (
    ADJUSTMENT_REASON_OPTIONS.find((option) => option.value === reason)
      ?.label ?? reason
  );
}

export function formatStockDelta(delta: string): string {
  const numeric = Number(delta);
  if (!Number.isFinite(numeric)) return delta;
  return numeric > 0 ? `+${delta}` : delta;
}

export function formatDateTime(value: string): string {
  return new Date(value).toLocaleString();
}

export function datetimeLocalToIso(value: string): string | undefined {
  const trimmed = value.trim();
  if (!trimmed) return undefined;
  const date = new Date(trimmed);
  if (Number.isNaN(date.getTime())) return undefined;
  return date.toISOString();
}

export function isoToDatetimeLocal(value: string | undefined): string {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  const pad = (part: number) => String(part).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(
    date.getDate(),
  )}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export function createIdempotencyKey(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) {
    return crypto.randomUUID();
  }
  return `idem-${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

const requiredSelection = (label: string) =>
  z.string().min(1, `${label} is required.`);

const positiveQuantity = z
  .string()
  .trim()
  .min(1, 'Quantity is required.')
  .refine(
    (value) =>
      value === '' ||
      (Number.isFinite(Number(value)) && Number(value) >= 0.001),
    'Quantity must be at least 0.001.',
  );

const signedQuantity = z
  .string()
  .trim()
  .min(1, 'Quantity is required.')
  .refine(
    (value) =>
      value === '' || (Number.isFinite(Number(value)) && Number(value) !== 0),
    'Quantity cannot be zero.',
  );

const movementMetadataShape = {
  reference: z
    .string()
    .trim()
    .max(255, 'Reference must be 255 characters or fewer.'),
  notes: z
    .string()
    .trim()
    .max(2000, 'Notes must be 2,000 characters or fewer.'),
  occurredAt: z
    .string()
    .trim()
    .refine(
      (value) =>
        value === '' || !Number.isNaN(Date.parse(value)),
      'Occurred at must be a valid date and time.',
    ),
};

export const StockReceiptIssueFormSchema = z.object({
  productId: requiredSelection('Product'),
  warehouseId: requiredSelection('Warehouse'),
  quantity: positiveQuantity,
  ...movementMetadataShape,
});
export type StockReceiptIssueFormValues = z.infer<
  typeof StockReceiptIssueFormSchema
>;

export const TransferStockFormSchema = z
  .object({
    productId: requiredSelection('Product'),
    sourceWarehouseId: requiredSelection('Source warehouse'),
    destinationWarehouseId: requiredSelection('Destination warehouse'),
    quantity: positiveQuantity,
    ...movementMetadataShape,
  })
  .superRefine((values, ctx) => {
    if (
      values.sourceWarehouseId &&
      values.destinationWarehouseId &&
      values.sourceWarehouseId === values.destinationWarehouseId
    ) {
      ctx.addIssue({
        code: 'custom',
        path: ['destinationWarehouseId'],
        message: 'Destination warehouse must be different from source warehouse.',
      });
    }
  });
export type TransferStockFormValues = z.infer<
  typeof TransferStockFormSchema
>;

export const AdjustStockFormSchema = z.object({
  productId: requiredSelection('Product'),
  warehouseId: requiredSelection('Warehouse'),
  quantity: signedQuantity,
  reasonCode: z.enum(
    ['DAMAGED', 'LOST', 'FOUND', 'CORRECTION', 'OPENING_BALANCE', 'OTHER'],
    'Choose an adjustment reason.',
  ),
  ...movementMetadataShape,
});
export type AdjustStockFormValues = z.infer<typeof AdjustStockFormSchema>;

export const ReverseStockMovementFormSchema = z.object({
  reason: z
    .string()
    .trim()
    .min(1, 'Reversal reason is required.')
    .max(2000, 'Reversal reason must be 2,000 characters or fewer.'),
});
export type ReverseStockMovementFormValues = z.infer<
  typeof ReverseStockMovementFormSchema
>;

function buildMovementMetadata(values: {
  reference: string;
  notes: string;
  occurredAt: string;
}) {
  const reference = values.reference.trim();
  const notes = values.notes.trim();
  const occurredAt = datetimeLocalToIso(values.occurredAt);

  return {
    ...(reference ? { reference } : {}),
    ...(notes ? { notes } : {}),
    ...(occurredAt ? { occurredAt } : {}),
  };
}

export function buildRecordReceiptBody(
  values: StockReceiptIssueFormValues,
  idempotencyKey: string,
): RecordReceiptBody {
  return {
    productId: values.productId,
    warehouseId: values.warehouseId,
    quantity: Number(values.quantity),
    idempotencyKey,
    ...buildMovementMetadata(values),
  };
}

export function buildRecordIssueBody(
  values: StockReceiptIssueFormValues,
  idempotencyKey: string,
): RecordIssueBody {
  return {
    productId: values.productId,
    warehouseId: values.warehouseId,
    quantity: Number(values.quantity),
    idempotencyKey,
    ...buildMovementMetadata(values),
  };
}

export function buildTransferStockBody(
  values: TransferStockFormValues,
  idempotencyKey: string,
): TransferStockBody {
  return {
    productId: values.productId,
    sourceWarehouseId: values.sourceWarehouseId,
    destinationWarehouseId: values.destinationWarehouseId,
    quantity: Number(values.quantity),
    idempotencyKey,
    ...buildMovementMetadata(values),
  };
}

export function buildAdjustStockBody(
  values: AdjustStockFormValues,
  idempotencyKey: string,
): AdjustStockBody {
  return {
    productId: values.productId,
    warehouseId: values.warehouseId,
    quantity: Number(values.quantity),
    reasonCode: values.reasonCode,
    idempotencyKey,
    ...buildMovementMetadata(values),
  };
}

export function buildReverseStockMovementBody(
  values: ReverseStockMovementFormValues,
  idempotencyKey: string,
): ReverseStockMovementBody {
  return {
    idempotencyKey,
    reason: values.reason.trim(),
  };
}
