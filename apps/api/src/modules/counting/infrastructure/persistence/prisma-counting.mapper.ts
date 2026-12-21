import { Prisma } from '@prisma/types/client.js';
import type {
  CountingAttemptRecord,
  CountingItemRecord,
  CountingSessionRecord,
} from '@counting/domain/ports/counting.repository.port.js';

interface CountingAttemptRow {
  id: string;
  organizationId: string;
  inventoryItemId: string;
  countedByMemberId: string;
  attemptNumber: number;
  countedQuantity: Prisma.Decimal;
  notes: string | null;
  isAccepted: boolean;
  countedAt: Date;
}

interface CountingItemRow {
  id: string;
  organizationId: string;
  sessionId: string;
  productId: string;
  snapshotQuantity: Prisma.Decimal;
  createdAt: Date;
  attempts: CountingAttemptRow[];
}

interface CountingSessionRow {
  id: string;
  organizationId: string;
  warehouseId: string;
  createdByMemberId: string;
  completedByMemberId: string | null;
  approvedByMemberId: string | null;
  name: string;
  status: CountingSessionRecord['status'];
  startedAt: Date | null;
  completedAt: Date | null;
  approvedAt: Date | null;
  cancelReason: string | null;
  createdAt: Date;
  updatedAt: Date;
  items: CountingItemRow[];
}

export class PrismaCountingMapper {
  static toAttempt(row: CountingAttemptRow): CountingAttemptRecord {
    return {
      id: row.id,
      organizationId: row.organizationId,
      inventoryItemId: row.inventoryItemId,
      countedByMemberId: row.countedByMemberId,
      attemptNumber: row.attemptNumber,
      countedQuantity: row.countedQuantity.toString(),
      notes: row.notes,
      isAccepted: row.isAccepted,
      countedAt: row.countedAt,
    };
  }

  static toItem(row: CountingItemRow): CountingItemRecord {
    return {
      id: row.id,
      organizationId: row.organizationId,
      sessionId: row.sessionId,
      productId: row.productId,
      snapshotQuantity: row.snapshotQuantity.toString(),
      createdAt: row.createdAt,
      attempts: row.attempts.map(PrismaCountingMapper.toAttempt),
    };
  }

  static toSession(row: CountingSessionRow): CountingSessionRecord {
    return {
      id: row.id,
      organizationId: row.organizationId,
      warehouseId: row.warehouseId,
      createdByMemberId: row.createdByMemberId,
      completedByMemberId: row.completedByMemberId,
      approvedByMemberId: row.approvedByMemberId,
      name: row.name,
      status: row.status,
      startedAt: row.startedAt,
      completedAt: row.completedAt,
      approvedAt: row.approvedAt,
      cancelReason: row.cancelReason,
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
      items: row.items.map(PrismaCountingMapper.toItem),
    };
  }
}