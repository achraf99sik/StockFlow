import type {
  SyncOperationRecord,
  SyncStatusSummary,
  SyncChangeRecord,
} from '@sync/domain/ports/sync.repository.port.js';
import type {
  SyncChangeDto,
  SyncOperationDtoResponse,
  SyncStatusDto,
} from '../dtos/sync-response.dto.js';

export function toSyncOperationDto(
  operation: SyncOperationRecord,
): SyncOperationDtoResponse {
  return {
    id: operation.id,
    operationId: operation.operationId,
    operationType: operation.operationType,
    entityType: operation.entityType,
    entityId: operation.entityId,
    status: operation.status,
    attempts: operation.attempts,
    nextRetryAt: operation.nextRetryAt.toISOString(),
    createdAt: operation.createdAt.toISOString(),
    processedAt: operation.processedAt?.toISOString() ?? null,
    errorMessage: operation.errorMessage,
  };
}

export function toSyncStatusDto(status: SyncStatusSummary): SyncStatusDto {
  return {
    deviceId: status.deviceId,
    lastSyncAt: status.lastSyncAt?.toISOString() ?? null,
    counts: status.counts,
    pending: status.pending,
    retry: status.retry,
    conflicted: status.conflicted,
    failed: status.failed,
    accepted: status.accepted,
  };
}

export function toSyncChangeDto(change: SyncChangeRecord): SyncChangeDto {
  return {
    id: change.id,
    sequence: change.sequence.toString(),
    entityType: change.entityType,
    entityId: change.entityId,
    changeType: change.changeType,
    payload: change.payload,
    createdAt: change.createdAt.toISOString(),
  };
}
