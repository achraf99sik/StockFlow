import { Prisma } from '@prisma/types/client.js';
import type {
  SyncChangeRecord,
  SyncDeviceRecord,
  SyncOperationRecord,
} from '@sync/domain/ports/sync.repository.port.js';

interface SyncOperationRow {
  id: string;
  organizationId: string;
  deviceId: string;
  operationId: string;
  operationType: SyncOperationRecord['operationType'];
  entityType: SyncOperationRecord['entityType'];
  entityId: string | null;
  payload: Prisma.JsonValue;
  result: Prisma.JsonValue | null;
  status: SyncOperationRecord['status'];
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

interface SyncChangeRow {
  id: string;
  organizationId: string;
  sequence: bigint;
  entityType: SyncChangeRecord['entityType'];
  entityId: string;
  changeType: SyncChangeRecord['changeType'];
  payload: Prisma.JsonValue | null;
  createdAt: Date;
}

interface SyncDeviceRow {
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

export class PrismaSyncMapper {
  static toOperation(row: SyncOperationRow): SyncOperationRecord {
    return {
      id: row.id,
      organizationId: row.organizationId,
      deviceId: row.deviceId,
      operationId: row.operationId,
      operationType: row.operationType,
      entityType: row.entityType,
      entityId: row.entityId,
      payload: row.payload as Record<string, unknown>,
      result: row.result as Record<string, unknown> | null,
      status: row.status,
      baseVersion: row.baseVersion,
      attempts: row.attempts,
      nextRetryAt: row.nextRetryAt,
      lockedAt: row.lockedAt,
      lockedBy: row.lockedBy,
      clientCreatedAt: row.clientCreatedAt,
      createdAt: row.createdAt,
      processedAt: row.processedAt,
      errorMessage: row.errorMessage,
    };
  }

  static toChange(row: SyncChangeRow): SyncChangeRecord {
    return {
      id: row.id,
      organizationId: row.organizationId,
      sequence: row.sequence,
      entityType: row.entityType,
      entityId: row.entityId,
      changeType: row.changeType,
      payload: row.payload as Record<string, unknown> | null,
      createdAt: row.createdAt,
    };
  }

  static toDevice(row: SyncDeviceRow): SyncDeviceRecord {
    return {
      id: row.id,
      organizationId: row.organizationId,
      memberId: row.memberId,
      name: row.name,
      platform: row.platform,
      lastSyncAt: row.lastSyncAt,
      revokedAt: row.revokedAt,
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
    };
  }
}