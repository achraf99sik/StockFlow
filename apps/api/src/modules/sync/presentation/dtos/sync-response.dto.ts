import type {
  SyncOperationType,
  SyncEntityType,
  SyncStatus,
} from '@prisma/types/enums.js';

export interface SyncOperationDtoResponse {
  id: string;
  operationId: string;
  operationType: SyncOperationType;
  entityType: SyncEntityType;
  entityId: string | null;
  status: SyncStatus;
  attempts: number;
  nextRetryAt: string;
  createdAt: string;
  processedAt: string | null;
  errorMessage: string | null;
}

export interface SyncStatusDto {
  deviceId: string;
  lastSyncAt: string | null;
  counts: Record<SyncStatus, number>;
  pending: number;
  retry: number;
  conflicted: number;
  failed: number;
  accepted: number;
}

export interface SyncChangeDto {
  id: string;
  sequence: string;
  entityType: SyncEntityType;
  entityId: string;
  changeType: 'UPSERT' | 'DELETE';
  payload: Record<string, unknown> | null;
  createdAt: string;
}
