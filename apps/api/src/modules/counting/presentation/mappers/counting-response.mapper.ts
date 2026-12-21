import type {
  CountingDifferenceRecord,
  CountingPage,
  CountingSessionRecord,
} from '@counting/domain/ports/counting.repository.port.js';
import type {
  CountingDifferenceDto,
  CountingPageDto,
  CountingSessionDto,
} from '../dtos/counting-response.dto.js';

export function toCountingSessionDto(
  session: CountingSessionRecord,
): CountingSessionDto {
  return {
    id: session.id,
    warehouseId: session.warehouseId,
    createdByMemberId: session.createdByMemberId,
    completedByMemberId: session.completedByMemberId,
    approvedByMemberId: session.approvedByMemberId,
    name: session.name,
    status: session.status,
    startedAt: session.startedAt?.toISOString() ?? null,
    completedAt: session.completedAt?.toISOString() ?? null,
    approvedAt: session.approvedAt?.toISOString() ?? null,
    cancelReason: session.cancelReason,
    createdAt: session.createdAt.toISOString(),
    updatedAt: session.updatedAt.toISOString(),
    items: session.items.map((item) => ({
      id: item.id,
      productId: item.productId,
      snapshotQuantity: item.snapshotQuantity,
      createdAt: item.createdAt.toISOString(),
      attempts: item.attempts.map((attempt) => ({
        id: attempt.id,
        inventoryItemId: attempt.inventoryItemId,
        countedByMemberId: attempt.countedByMemberId,
        attemptNumber: attempt.attemptNumber,
        countedQuantity: attempt.countedQuantity,
        notes: attempt.notes,
        isAccepted: attempt.isAccepted,
        countedAt: attempt.countedAt.toISOString(),
      })),
    })),
  };
}

export function toCountingDifferenceDto(
  difference: CountingDifferenceRecord,
): CountingDifferenceDto {
  return {
    itemId: difference.itemId,
    productId: difference.productId,
    snapshotQuantity: difference.snapshotQuantity,
    countedQuantity: difference.countedQuantity,
    difference: difference.difference,
  };
}

export function toCountingPageDto(
  page: CountingPage<CountingSessionRecord>,
): CountingPageDto {
  return {
    items: page.items.map(toCountingSessionDto),
    total: page.total,
    page: page.page,
    limit: page.limit,
  };
}
