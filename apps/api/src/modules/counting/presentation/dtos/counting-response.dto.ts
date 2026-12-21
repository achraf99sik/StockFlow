export interface CountingAttemptDto {
  id: string;
  inventoryItemId: string;
  countedByMemberId: string;
  attemptNumber: number;
  countedQuantity: string;
  notes: string | null;
  isAccepted: boolean;
  countedAt: string;
}

export interface CountingItemDto {
  id: string;
  productId: string;
  snapshotQuantity: string;
  createdAt: string;
  attempts: CountingAttemptDto[];
}

export interface CountingSessionDto {
  id: string;
  warehouseId: string;
  createdByMemberId: string;
  completedByMemberId: string | null;
  approvedByMemberId: string | null;
  name: string;
  status: 'DRAFT' | 'IN_PROGRESS' | 'COMPLETED' | 'CANCELLED';
  startedAt: string | null;
  completedAt: string | null;
  approvedAt: string | null;
  cancelReason: string | null;
  createdAt: string;
  updatedAt: string;
  items: CountingItemDto[];
}

export interface CountingDifferenceDto {
  itemId: string;
  productId: string;
  snapshotQuantity: string;
  countedQuantity: string;
  difference: string;
}

export interface CountingPageDto {
  items: CountingSessionDto[];
  total: number;
  page: number;
  limit: number;
}
