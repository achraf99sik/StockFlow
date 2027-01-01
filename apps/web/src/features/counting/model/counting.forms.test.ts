import { describe, expect, it } from 'vitest';
import type {
  CountingAttempt,
  CountingSession,
} from '../api/counting.queries.js';
import {
  CancelInventoryCountFormSchema,
  RecordPhysicalQuantityFormSchema,
  StartInventoryCountFormSchema,
  applyAcceptedAttemptToSession,
  buildCancelInventoryCountBody,
  buildRecordPhysicalQuantitiesBody,
  buildStartInventoryCountBody,
  countingStatusLabel,
  decimalDifference,
  formatCountDateTime,
  formatSignedDecimal,
  itemCountedQuantity,
  itemDifference,
  latestAcceptedAttempt,
  summarizeCountSession,
} from './counting.forms.js';
import {
  DEFAULT_COUNT_PAGE_SIZE,
  clearCountsSearch,
  countsSearchSchema,
  countsSearchToQuery,
} from './counting-search.js';

const memberId = '0190f1b2-0000-7000-8000-000000000002';
const productId = '0190f1b2-0000-7000-8000-000000000020';
const warehouseId = '0190f1b2-0000-7000-8000-000000000030';
const sessionId = '0190f1b2-0000-7000-8000-000000000040';
const itemId = '0190f1b2-0000-7000-8000-000000000041';
const secondItemId = '0190f1b2-0000-7000-8000-000000000042';
const secondProductId = '0190f1b2-0000-7000-8000-000000000021';

function buildAttempt(
  overrides: Partial<CountingAttempt> = {},
): CountingAttempt {
  return {
    id: '0190f1b2-0000-7000-8000-000000000050',
    inventoryItemId: itemId,
    countedByMemberId: memberId,
    attemptNumber: 1,
    countedQuantity: '10',
    notes: null,
    isAccepted: true,
    countedAt: '2026-02-01T10:00:00.000Z',
    ...overrides,
  };
}

function buildSession(
  items: CountingSession['items'] = [],
): CountingSession {
  return {
    id: sessionId,
    warehouseId,
    createdByMemberId: memberId,
    completedByMemberId: null,
    approvedByMemberId: null,
    name: 'Cycle count',
    status: 'IN_PROGRESS',
    startedAt: '2026-02-01T09:00:00.000Z',
    completedAt: null,
    approvedAt: null,
    cancelReason: null,
    createdAt: '2026-02-01T09:00:00.000Z',
    updatedAt: '2026-02-01T09:00:00.000Z',
    items,
  };
}

describe('counting form schemas', () => {
  it('validates and builds start count bodies', () => {
    const values = StartInventoryCountFormSchema.parse({
      warehouseId,
      name: '  Cycle count  ',
    });
    expect(buildStartInventoryCountBody(values)).toEqual({
      warehouseId,
      name: 'Cycle count',
    });
    expect(
      StartInventoryCountFormSchema.safeParse({
        warehouseId: '',
        name: '   ',
      }).success,
    ).toBe(false);
  });

  it('validates counted quantities and notes', () => {
    const zero = RecordPhysicalQuantityFormSchema.parse({
      countedQuantity: ' 0 ',
      notes: '',
    });
    expect(buildRecordPhysicalQuantitiesBody(itemId, zero)).toEqual({
      itemId,
      countedQuantity: 0,
    });

    const withNotes = RecordPhysicalQuantityFormSchema.parse({
      countedQuantity: '12.5',
      notes: '  Found in aisle B  ',
    });
    expect(buildRecordPhysicalQuantitiesBody(itemId, withNotes)).toEqual({
      itemId,
      countedQuantity: 12.5,
      notes: 'Found in aisle B',
    });

    expect(
      RecordPhysicalQuantityFormSchema.safeParse({
        countedQuantity: '-1',
        notes: '',
      }).success,
    ).toBe(false);
    expect(
      RecordPhysicalQuantityFormSchema.safeParse({
        countedQuantity: '',
        notes: '',
      }).success,
    ).toBe(false);
  });

  it('validates optional cancellation reasons', () => {
    const empty = CancelInventoryCountFormSchema.parse({ reason: '   ' });
    expect(buildCancelInventoryCountBody(empty)).toEqual({});

    const values = CancelInventoryCountFormSchema.parse({
      reason: '  Wrong warehouse  ',
    });
    expect(buildCancelInventoryCountBody(values)).toEqual({
      reason: 'Wrong warehouse',
    });
    expect(
      CancelInventoryCountFormSchema.safeParse({
        reason: 'x'.repeat(2001),
      }).success,
    ).toBe(false);
  });
});

describe('counting calculations', () => {
  it('calculates exact decimal differences', () => {
    expect(decimalDifference('12.5', '10')).toBe('2.5');
    expect(decimalDifference('9.999', '10.5')).toBe('-0.501');
    expect(decimalDifference('10.000', '10')).toBe('0');
    expect(decimalDifference('0', '0.25')).toBe('-0.25');
    expect(decimalDifference('bad', '1')).toBeNull();
  });

  it('formats signed differences and dates', () => {
    expect(formatSignedDecimal('2.5')).toBe('+2.5');
    expect(formatSignedDecimal('-1')).toBe('-1');
    expect(formatSignedDecimal('0.000')).toBe('0');
    expect(formatCountDateTime(null)).toBe('—');
    expect(formatCountDateTime('2026-02-01T09:00:00.000Z')).toBe(
      new Date('2026-02-01T09:00:00.000Z').toLocaleString(),
    );
    expect(countingStatusLabel('IN_PROGRESS')).toBe('In progress');
    expect(countingStatusLabel('COMPLETED')).toBe('Completed');
  });

  it('summarizes counts and applies accepted attempts', () => {
    const superseded = buildAttempt({
      id: '0190f1b2-0000-7000-8000-000000000051',
      countedQuantity: '9',
      isAccepted: false,
    });
    const accepted = buildAttempt({
      id: '0190f1b2-0000-7000-8000-000000000052',
      attemptNumber: 2,
      countedQuantity: '12.5',
      notes: 'Recount',
    });
    const session = buildSession([
      {
        id: itemId,
        productId,
        snapshotQuantity: '10',
        createdAt: '2026-02-01T09:00:00.000Z',
        attempts: [superseded, accepted],
      },
      {
        id: secondItemId,
        productId: secondProductId,
        snapshotQuantity: '3',
        createdAt: '2026-02-01T09:00:00.000Z',
        attempts: [],
      },
    ]);

    expect(latestAcceptedAttempt(session.items[0]!)).toEqual(accepted);
    expect(itemCountedQuantity(session.items[0]!)).toBe('12.5');
    expect(itemDifference(session.items[0]!)).toBe('2.5');
    expect(itemDifference(session.items[1]!)).toBeNull();
    expect(summarizeCountSession(session)).toEqual({
      recordedItems: 1,
      totalItems: 2,
      varianceCount: 1,
    });

    const nextAttempt = buildAttempt({
      id: '0190f1b2-0000-7000-8000-000000000053',
      attemptNumber: 3,
      countedQuantity: '11',
      countedAt: '2026-02-01T11:00:00.000Z',
    });
    const updated = applyAcceptedAttemptToSession(session, nextAttempt);
    const updatedItem = updated.items[0]!;
    expect(updated.updatedAt).toBe('2026-02-01T11:00:00.000Z');
    expect(updatedItem.attempts).toHaveLength(3);
    expect(updatedItem.attempts[1]?.isAccepted).toBe(false);
    expect(latestAcceptedAttempt(updatedItem)).toEqual(nextAttempt);
    expect(itemDifference(updatedItem)).toBe('1');
  });
});

describe('counts search params', () => {
  it('normalizes search params and converts them to query filters', () => {
    expect(
      countsSearchSchema.parse({ warehouseId: 'bad', page: '0' }),
    ).toEqual({ warehouseId: undefined, page: undefined });
    expect(
      countsSearchSchema.parse({ warehouseId, page: '3' }),
    ).toEqual({ warehouseId, page: 3 });
    expect(countsSearchToQuery(clearCountsSearch())).toEqual({
      warehouseId: undefined,
      page: 1,
      limit: DEFAULT_COUNT_PAGE_SIZE,
    });
    expect(countsSearchToQuery({ warehouseId, page: 2 })).toEqual({
      warehouseId,
      page: 2,
      limit: DEFAULT_COUNT_PAGE_SIZE,
    });
  });
});
