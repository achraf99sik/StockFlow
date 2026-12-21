export const COUNTING_REPOSITORY = Symbol('COUNTING_REPOSITORY');

export interface CountingAttemptRecord {
  id: string;
  organizationId: string;
  inventoryItemId: string;
  countedByMemberId: string;
  attemptNumber: number;
  countedQuantity: string;
  notes: string | null;
  isAccepted: boolean;
  countedAt: Date;
}

export interface CountingItemRecord {
  id: string;
  organizationId: string;
  sessionId: string;
  productId: string;
  snapshotQuantity: string;
  createdAt: Date;
  attempts: CountingAttemptRecord[];
}

export interface CountingSessionRecord {
  id: string;
  organizationId: string;
  warehouseId: string;
  createdByMemberId: string;
  completedByMemberId: string | null;
  approvedByMemberId: string | null;
  name: string;
  status: 'DRAFT' | 'IN_PROGRESS' | 'COMPLETED' | 'CANCELLED';
  startedAt: Date | null;
  completedAt: Date | null;
  approvedAt: Date | null;
  cancelReason: string | null;
  createdAt: Date;
  updatedAt: Date;
  items: CountingItemRecord[];
}

export interface CountingDifferenceRecord {
  itemId: string;
  productId: string;
  snapshotQuantity: string;
  countedQuantity: string;
  difference: string;
}

export interface StartCountInput {
  organizationId: string;
  warehouseId: string;
  createdByMemberId: string;
  name: string;
}

export interface RecordCountAttemptInput {
  organizationId: string;
  sessionId: string;
  itemId: string;
  countedByMemberId: string;
  countedQuantity: string;
  notes?: string;
}

export interface ApproveCountInput {
  organizationId: string;
  sessionId: string;
  approvedByMemberId: string;
}

export interface CancelCountInput {
  organizationId: string;
  sessionId: string;
  cancelledByMemberId: string;
  reason?: string;
}

export interface PreviousCountsFilter {
  organizationId: string;
  warehouseId?: string;
  page: number;
  limit: number;
}

export interface CountingPage<T> {
  items: T[];
  total: number;
  page: number;
  limit: number;
}

export interface CountingRepositoryPort {
  startCount(input: StartCountInput): Promise<CountingSessionRecord>;
  findSessionById(
    organizationId: string,
    sessionId: string,
  ): Promise<CountingSessionRecord | null>;
  recordAttempt(
    input: RecordCountAttemptInput,
  ): Promise<CountingAttemptRecord>;
  reviewDifferences(
    organizationId: string,
    sessionId: string,
  ): Promise<CountingDifferenceRecord[]>;
  approveCount(input: ApproveCountInput): Promise<CountingSessionRecord>;
  cancelCount(input: CancelCountInput): Promise<CountingSessionRecord>;
  listPreviousCounts(
    filter: PreviousCountsFilter,
  ): Promise<CountingPage<CountingSessionRecord>>;
}