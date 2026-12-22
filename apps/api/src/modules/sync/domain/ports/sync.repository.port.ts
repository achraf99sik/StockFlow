import type {
  ChangeType,
  SyncEntityType,
  SyncOperationType,
  SyncStatus,
} from '@prisma/types/enums.js';

export const SYNC_REPOSITORY = Symbol('SYNC_REPOSITORY');

export interface SyncOperationRecord {
  id: string;
  organizationId: string;
  deviceId: string;
  operationId: string;
  operationType: SyncOperationType;
  entityType: SyncEntityType;
  entityId: string | null;
  payload: Record<string, unknown>;
  result: Record<string, unknown> | null;
  status: SyncStatus;
  baseVersion: number | null;
  attempts: number;
  nextRetryAt: Date;
  lockedAt: Date | null;
  lockedBy: string | null;
  clientCreatedAt: Date | null;
  createdAt: Date;
  processedAt: Date | null;
  errorMessage: string | null;
}

export interface SyncChangeRecord {
  id: string;
  organizationId: string;
  sequence: bigint;
  entityType: SyncEntityType;
  entityId: string;
  changeType: ChangeType;
  payload: Record<string, unknown> | null;
  createdAt: Date;
}

export interface SyncDeviceRecord {
  id: string;
  organizationId: string;
  memberId: string;
  name: string;
  platform: string | null;
  lastSyncAt: Date | null;
  revokedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface SyncStatusSummary {
  deviceId: string;
  lastSyncAt: Date | null;
  counts: Record<SyncStatus, number>;
  pending: number;
  retry: number;
  conflicted: number;
  failed: number;
  accepted: number;
}

export interface SyncOperationInput {
  operationId: string;
  operationType: SyncOperationType;
  entityType: SyncEntityType;
  entityId?: string;
  payload: Record<string, unknown>;
  baseVersion?: number;
  clientCreatedAt?: Date;
}

export interface RecordOperationsInput {
  organizationId: string;
  deviceId: string;
  operations: SyncOperationInput[];
}

export interface EnsureDeviceInput {
  organizationId: string;
  memberId: string;
  deviceId: string;
  name: string;
  platform?: string;
}

export interface SyncRepositoryPort {
  ensureDevice(input: EnsureDeviceInput): Promise<SyncDeviceRecord>;
  recordOperations(input: RecordOperationsInput): Promise<SyncOperationRecord[]>;
  findOperation(
    organizationId: string,
    operationId: string,
  ): Promise<SyncOperationRecord | null>;
  claimNextOperation(
    organizationId: string,
    deviceId: string,
    workerId: string,
  ): Promise<SyncOperationRecord | null>;
  markOperationAccepted(
    organizationId: string,
    operationId: string,
    result: Record<string, unknown>,
  ): Promise<void>;
  markOperationRejected(
    organizationId: string,
    operationId: string,
    errorMessage: string,
  ): Promise<void>;
  markOperationConflict(
    organizationId: string,
    operationId: string,
    errorMessage: string,
  ): Promise<void>;
  markOperationRetry(
    organizationId: string,
    operationId: string,
    errorMessage: string,
  ): Promise<void>;
  updateDeviceLastSync(
    organizationId: string,
    deviceId: string,
  ): Promise<void>;
  getStatus(
    organizationId: string,
    deviceId: string,
  ): Promise<SyncStatusSummary>;
  resolveConflict(
    organizationId: string,
    operationId: string,
    resolution: 'REJECTED' | 'RETRY',
  ): Promise<SyncOperationRecord>;
  retryFailed(
    organizationId: string,
    deviceId: string,
  ): Promise<number>;
  appendChange(
    organizationId: string,
    entityType: SyncEntityType,
    entityId: string,
    changeType: ChangeType,
    payload: Record<string, unknown>,
    operationId?: string,
  ): Promise<SyncChangeRecord>;
  pullChanges(
    organizationId: string,
    afterSequence: bigint,
    limit: number,
  ): Promise<{
    changes: SyncChangeRecord[];
    nextSequence: bigint;
  }>;
}