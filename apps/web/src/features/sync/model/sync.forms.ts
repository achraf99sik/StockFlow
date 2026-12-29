import {
  ChangeTypeSchema,
  SyncEntityTypeSchema,
  SyncOperationRequestSchema,
  SyncStatusSchema,
  type CachedDataResponseSchema,
  type InferSchema,
  type SyncChangeSchema,
  type SyncOperationResponseSchema,
  type SyncStatusResponseSchema,
} from '@stockflow/contracts';
import { z } from 'zod';
import { productUnitLabel } from '@catalog/model/catalog.forms.js';
import type {
  CatalogProduct,
  CatalogWarehouse,
} from '@catalog/api/catalog.queries.js';
import {
  ADJUSTMENT_REASON_OPTIONS,
  datetimeLocalToIso,
  formatDateTime,
  isoToDatetimeLocal,
} from '@inventory/model/inventory.forms.js';

export type SyncOperationStatus = InferSchema<typeof SyncStatusSchema>;
export type SyncOperationType = InferSchema<
  typeof SyncOperationResponseSchema
>['operationType'];
export type SyncEntityType = InferSchema<typeof SyncEntityTypeSchema>;
export type SyncChangeType = InferSchema<typeof ChangeTypeSchema>;
export type SyncChange = InferSchema<typeof SyncChangeSchema>;
export type SyncOperationResponse = InferSchema<
  typeof SyncOperationResponseSchema
>;
export type SyncStatusResponse = InferSchema<typeof SyncStatusResponseSchema>;
export type CachedData = InferSchema<typeof CachedDataResponseSchema>;
export type SyncOperationRequest = InferSchema<
  typeof SyncOperationRequestSchema
>;

export type OfflineMovementType =
  | 'RECEIPT'
  | 'ISSUE'
  | 'TRANSFER'
  | 'ADJUSTMENT';

export interface LocalSyncOperation {
  operationId: string;
  organizationId: string;
  deviceId: string;
  operationType: SyncOperationType;
  entityType: SyncEntityType;
  entityId: string | null;
  payload: Record<string, unknown>;
  baseVersion: number | null;
  clientCreatedAt: string;
  status: SyncOperationStatus;
  attempts: number;
  nextRetryAt: string | null;
  createdAt: string;
  updatedAt: string;
  processedAt: string | null;
  errorMessage: string | null;
  serverOperationId: string | null;
  serverEntityId: string | null;
}

export interface SyncMetaRecord {
  key: string;
  organizationId: string;
  deviceId: string;
  deviceName: string;
  platform: string | null;
  deviceRegistered: boolean;
  lastSyncAt: string | null;
  lastPulledSequence: string | null;
  updatedAt: string;
}

export interface CachedOrganizationData extends CachedData {
  organizationId: string;
  cachedAt: string;
}

export interface LocalSyncChange extends SyncChange {
  key: string;
  organizationId: string;
  pulledAt: string;
}

export const OFFLINE_MOVEMENT_TYPE_OPTIONS: ReadonlyArray<{
  value: OfflineMovementType;
  label: string;
}> = [
  { value: 'RECEIPT', label: 'Receipt' },
  { value: 'ISSUE', label: 'Issue' },
  { value: 'TRANSFER', label: 'Transfer' },
  { value: 'ADJUSTMENT', label: 'Adjustment' },
];

const SYNC_STATUS_LABELS: Record<SyncOperationStatus, string> = {
  PENDING: 'Pending',
  PROCESSING: 'Processing',
  ACCEPTED: 'Synced',
  REJECTED: 'Rejected',
  CONFLICT: 'Conflict',
  RETRY: 'Retry scheduled',
  FAILED: 'Failed',
};

const SYNC_OPERATION_TYPE_LABELS: Record<SyncOperationType, string> = {
  CREATE: 'Create',
  UPDATE: 'Update',
  DELETE: 'Delete',
};

const SYNC_ENTITY_TYPE_LABELS: Record<SyncEntityType, string> = {
  PRODUCT: 'Product',
  CATEGORY: 'Category',
  WAREHOUSE: 'Warehouse',
  STOCK_MOVEMENT: 'Stock movement',
  INVENTORY_SESSION: 'Inventory count',
  INVENTORY_ITEM: 'Count item',
};

const SYNC_CHANGE_TYPE_LABELS: Record<SyncChangeType, string> = {
  UPSERT: 'Upsert',
  DELETE: 'Delete',
};

export function syncStatusLabel(status: SyncOperationStatus): string {
  return SYNC_STATUS_LABELS[status] ?? status;
}

export function syncOperationTypeLabel(type: SyncOperationType): string {
  return SYNC_OPERATION_TYPE_LABELS[type] ?? type;
}

export function syncEntityTypeLabel(entityType: SyncEntityType): string {
  return SYNC_ENTITY_TYPE_LABELS[entityType] ?? entityType;
}

export function syncChangeTypeLabel(changeType: SyncChangeType): string {
  return SYNC_CHANGE_TYPE_LABELS[changeType] ?? changeType;
}

export function offlineMovementTypeLabel(type: OfflineMovementType): string {
  return (
    OFFLINE_MOVEMENT_TYPE_OPTIONS.find((option) => option.value === type)
      ?.label ?? type
  );
}

function isOfflineMovementType(value: unknown): value is OfflineMovementType {
  return (
    typeof value === 'string' &&
    OFFLINE_MOVEMENT_TYPE_OPTIONS.some((option) => option.value === value)
  );
}

export function formatSyncDateTime(value: string | null | undefined): string {
  if (!value) return 'Never';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return formatDateTime(value);
}

export function createSyncUuid(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (char) => {
    const random = Math.floor(Math.random() * 16);
    const value = char === 'x' ? random : (random & 0x3) | 0x8;
    return value.toString(16);
  });
}

export function defaultDeviceName(): string {
  return 'StockFlow Web';
}

export function defaultDevicePlatform(): string {
  return 'web';
}

export function syncMetaKey(organizationId: string): string {
  return `device:${organizationId}`;
}

export { isoToDatetimeLocal };

const offlineMovementMetadataShape = {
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
      (value) => value === '' || !Number.isNaN(Date.parse(value)),
      'Occurred at must be a valid date and time.',
    ),
};

export const OfflineStockMovementFormSchema = z
  .object({
    type: z.enum(
      ['RECEIPT', 'ISSUE', 'TRANSFER', 'ADJUSTMENT'],
      'Choose a valid movement type.',
    ),
    productId: z.string().trim().min(1, 'Product is required.'),
    warehouseId: z.string(),
    sourceWarehouseId: z.string(),
    destinationWarehouseId: z.string(),
    quantity: z.string().trim().min(1, 'Quantity is required.'),
    reasonCode: z.string(),
    ...offlineMovementMetadataShape,
  })
  .superRefine((values, ctx) => {
    const quantity = Number(values.quantity);

    if (values.quantity !== '' && !Number.isFinite(quantity)) {
      ctx.addIssue({
        code: 'custom',
        path: ['quantity'],
        message: 'Quantity must be a number.',
      });
    } else if (values.type === 'ADJUSTMENT') {
      if (quantity === 0) {
        ctx.addIssue({
          code: 'custom',
          path: ['quantity'],
          message: 'Adjustment quantity cannot be zero.',
        });
      }
    } else if (!(quantity > 0)) {
      ctx.addIssue({
        code: 'custom',
        path: ['quantity'],
        message: 'Quantity must be greater than zero.',
      });
    }

    if (values.type === 'TRANSFER') {
      if (!values.sourceWarehouseId) {
        ctx.addIssue({
          code: 'custom',
          path: ['sourceWarehouseId'],
          message: 'Source warehouse is required.',
        });
      }
      if (!values.destinationWarehouseId) {
        ctx.addIssue({
          code: 'custom',
          path: ['destinationWarehouseId'],
          message: 'Destination warehouse is required.',
        });
      }
      if (
        values.sourceWarehouseId &&
        values.destinationWarehouseId &&
        values.sourceWarehouseId === values.destinationWarehouseId
      ) {
        ctx.addIssue({
          code: 'custom',
          path: ['destinationWarehouseId'],
          message:
            'Destination warehouse must be different from source warehouse.',
        });
      }
    } else if (!values.warehouseId) {
      ctx.addIssue({
        code: 'custom',
        path: ['warehouseId'],
        message: 'Warehouse is required.',
      });
    }

    if (values.type === 'ADJUSTMENT') {
      if (
        !ADJUSTMENT_REASON_OPTIONS.some(
          (option) => option.value === values.reasonCode,
        )
      ) {
        ctx.addIssue({
          code: 'custom',
          path: ['reasonCode'],
          message: 'Choose an adjustment reason.',
        });
      }
    }
  });
export type OfflineStockMovementFormValues = z.infer<
  typeof OfflineStockMovementFormSchema
>;

export function buildOfflineMovementPayload(
  operationId: string,
  values: OfflineStockMovementFormValues,
): Record<string, unknown> {
  const reference = values.reference.trim();
  const notes = values.notes.trim();
  const occurredAt = datetimeLocalToIso(values.occurredAt);
  const metadata = {
    idempotencyKey: operationId,
    ...(reference ? { reference } : {}),
    ...(notes ? { notes } : {}),
    ...(occurredAt ? { occurredAt } : {}),
  };

  if (values.type === 'TRANSFER') {
    return {
      type: values.type,
      productId: values.productId,
      sourceWarehouseId: values.sourceWarehouseId,
      destinationWarehouseId: values.destinationWarehouseId,
      quantity: Number(values.quantity),
      ...metadata,
    };
  }

  if (values.type === 'ADJUSTMENT') {
    return {
      type: values.type,
      productId: values.productId,
      warehouseId: values.warehouseId,
      quantity: Number(values.quantity),
      reasonCode: values.reasonCode,
      ...metadata,
    };
  }

  return {
    type: values.type,
    productId: values.productId,
    warehouseId: values.warehouseId,
    quantity: Number(values.quantity),
    ...metadata,
  };
}

export function buildLocalSyncOperation(input: {
  operationId: string;
  organizationId: string;
  deviceId: string;
  values: OfflineStockMovementFormValues;
  createdAt?: string;
}): LocalSyncOperation {
  const createdAt = input.createdAt ?? new Date().toISOString();
  const payload = buildOfflineMovementPayload(
    input.operationId,
    input.values,
  );

  return {
    operationId: input.operationId,
    organizationId: input.organizationId,
    deviceId: input.deviceId,
    operationType: 'CREATE',
    entityType: 'STOCK_MOVEMENT',
    entityId: null,
    payload,
    baseVersion: null,
    clientCreatedAt: createdAt,
    status: 'PENDING',
    attempts: 0,
    nextRetryAt: null,
    createdAt,
    updatedAt: createdAt,
    processedAt: null,
    errorMessage: null,
    serverOperationId: null,
    serverEntityId: null,
  };
}

export function toSyncOperationRequest(
  operation: LocalSyncOperation,
): SyncOperationRequest {
  return {
    operationId: operation.operationId,
    operationType: operation.operationType,
    entityType: operation.entityType,
    ...(operation.entityId ? { entityId: operation.entityId } : {}),
    payload: operation.payload,
    ...(operation.baseVersion !== null
      ? { baseVersion: operation.baseVersion }
      : {}),
    ...(operation.clientCreatedAt
      ? { clientCreatedAt: operation.clientCreatedAt }
      : {}),
  };
}

export function isPushableOperation(operation: LocalSyncOperation): boolean {
  return (
    operation.status === 'PENDING' || operation.status === 'RETRY'
  );
}

export function isFailedOperation(operation: LocalSyncOperation): boolean {
  return operation.status === 'REJECTED' || operation.status === 'FAILED';
}

export function countLocalOperationsByStatus(
  operations: readonly LocalSyncOperation[],
): Record<SyncOperationStatus, number> {
  const counts: Record<SyncOperationStatus, number> = {
    PENDING: 0,
    PROCESSING: 0,
    ACCEPTED: 0,
    REJECTED: 0,
    CONFLICT: 0,
    RETRY: 0,
    FAILED: 0,
  };
  for (const operation of operations) {
    counts[operation.status] += 1;
  }
  return counts;
}

function stringField(
  payload: Record<string, unknown>,
  key: string,
): string | null {
  const value = payload[key];
  return typeof value === 'string' && value.trim() ? value : null;
}

function numberField(
  payload: Record<string, unknown>,
  key: string,
): number | null {
  const value = payload[key];
  return typeof value === 'number' && Number.isFinite(value) ? value : null;
}

export function describeOfflineMovementPayload(
  payload: Record<string, unknown>,
  productsById: ReadonlyMap<string, CatalogProduct>,
  warehousesById: ReadonlyMap<string, CatalogWarehouse>,
): string {
  const type = payload.type;
  const movementLabel = isOfflineMovementType(type)
    ? offlineMovementTypeLabel(type)
    : 'Stock movement';
  const productId = stringField(payload, 'productId');
  const product = productId ? productsById.get(productId) : undefined;
  const productLabel = product
    ? `${product.name} (${product.sku})`
    : productId
      ? `Product ${productId}`
      : 'Unknown product';
  const quantity = numberField(payload, 'quantity');
  const unit = product ? productUnitLabel(product.unit) : '';
  const quantityLabel =
    quantity !== null ? `${quantity}${unit ? ` ${unit}` : ''}` : '';

  const warehouseLabel = (warehouseId: string | null) => {
    if (!warehouseId) return 'Unknown warehouse';
    const warehouse = warehousesById.get(warehouseId);
    return warehouse
      ? `${warehouse.name} (${warehouse.code})`
      : `Warehouse ${warehouseId}`;
  };

  let locationLabel: string;
  if (type === 'TRANSFER') {
    locationLabel = `${warehouseLabel(
      stringField(payload, 'sourceWarehouseId'),
    )} → ${warehouseLabel(stringField(payload, 'destinationWarehouseId'))}`;
  } else {
    locationLabel = warehouseLabel(
      stringField(payload, 'warehouseId'),
    );
  }

  const reasonCode =
    type === 'ADJUSTMENT' ? stringField(payload, 'reasonCode') : null;
  const reasonLabel = reasonCode
    ? ADJUSTMENT_REASON_OPTIONS.find((option) => option.value === reasonCode)
        ?.label ?? reasonCode
    : null;

  return [
    movementLabel,
    productLabel,
    quantityLabel,
    locationLabel,
    ...(reasonLabel ? [reasonLabel] : []),
  ]
    .filter(Boolean)
    .join(' · ');
}

export function describeSyncChange(change: SyncChange): string {
  const payload = change.payload;
  if (!payload) {
    return `${syncChangeTypeLabel(change.changeType)} ${syncEntityTypeLabel(
      change.entityType,
    ).toLowerCase()}`;
  }

  if (
    change.entityType === 'STOCK_MOVEMENT' &&
    typeof payload.type === 'string'
  ) {
    const entries = Array.isArray(payload.entries) ? payload.entries.length : 0;
    const typeLabel = isOfflineMovementType(payload.type)
      ? offlineMovementTypeLabel(payload.type)
      : payload.type;
    return `${typeLabel} movement${
      entries > 0 ? ` (${entries} ${entries === 1 ? 'entry' : 'entries'})` : ''
    }`;
  }

  const serialized = JSON.stringify(payload);
  return serialized.length > 80
    ? `${serialized.slice(0, 77)}...`
    : serialized;
}

export function formatChangePayload(
  payload: Record<string, unknown> | null,
): string {
  if (!payload) return 'No payload';
  return JSON.stringify(payload, null, 2);
}
