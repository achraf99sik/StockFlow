import { describe, expect, it } from 'vitest';
import {
  AdjustStockFormSchema,
  ReverseStockMovementFormSchema,
  StockReceiptIssueFormSchema,
  TransferStockFormSchema,
  buildAdjustStockBody,
  buildRecordIssueBody,
  buildRecordReceiptBody,
  buildReverseStockMovementBody,
  buildTransferStockBody,
  datetimeLocalToIso,
  formatStockDelta,
  isoToDatetimeLocal,
  movementTypeLabel,
} from './inventory.forms.js';
import {
  DEFAULT_STOCK_PAGE_SIZE,
  stockBalancesSearchSchema,
  stockBalancesSearchToQuery,
  stockMovementsSearchSchema,
  stockMovementsSearchToQuery,
} from './stock-search.js';

const productId = '0190f1b2-0000-7000-8000-000000000020';
const warehouseId = '0190f1b2-0000-7000-8000-000000000030';
const destinationWarehouseId = '0190f1b2-0000-7000-8000-000000000031';

describe('inventory movement forms', () => {
  it('builds receipt bodies with trimmed metadata and ISO occurredAt', () => {
    const values = StockReceiptIssueFormSchema.parse({
      productId,
      warehouseId,
      quantity: ' 5.5 ',
      reference: ' PO-100 ',
      notes: ' Delivered ',
      occurredAt: '2026-01-02T10:30',
    });

    expect(buildRecordReceiptBody(values, 'receipt-key')).toEqual({
      productId,
      warehouseId,
      quantity: 5.5,
      idempotencyKey: 'receipt-key',
      reference: 'PO-100',
      notes: 'Delivered',
      occurredAt: new Date('2026-01-02T10:30').toISOString(),
    });

    expect(buildRecordIssueBody(values, 'issue-key')).toMatchObject({
      productId,
      warehouseId,
      quantity: 5.5,
      idempotencyKey: 'issue-key',
    });
  });

  it('omits blank optional metadata', () => {
    const values = StockReceiptIssueFormSchema.parse({
      productId,
      warehouseId,
      quantity: '2',
      reference: '  ',
      notes: '',
      occurredAt: '',
    });

    expect(buildRecordReceiptBody(values, 'key')).toEqual({
      productId,
      warehouseId,
      quantity: 2,
      idempotencyKey: 'key',
    });
  });

  it('rejects non-positive quantities and identical transfer warehouses', () => {
    const quantityResult = StockReceiptIssueFormSchema.safeParse({
      productId,
      warehouseId,
      quantity: '0',
      reference: '',
      notes: '',
      occurredAt: '',
    });
    expect(quantityResult.success).toBe(false);

    const transferResult = TransferStockFormSchema.safeParse({
      productId,
      sourceWarehouseId: warehouseId,
      destinationWarehouseId: warehouseId,
      quantity: '2',
      reference: '',
      notes: '',
      occurredAt: '',
    });
    expect(transferResult.success).toBe(false);
    if (!transferResult.success) {
      expect(transferResult.error.issues[0]?.message).toBe(
        'Destination warehouse must be different from source warehouse.',
      );
    }
  });

  it('builds transfer and adjustment bodies including signed adjustments', () => {
    const transferValues = TransferStockFormSchema.parse({
      productId,
      sourceWarehouseId: warehouseId,
      destinationWarehouseId,
      quantity: '3',
      reference: ' MOVE-1 ',
      notes: '',
      occurredAt: '',
    });
    expect(buildTransferStockBody(transferValues, 'transfer-key')).toEqual({
      productId,
      sourceWarehouseId: warehouseId,
      destinationWarehouseId,
      quantity: 3,
      idempotencyKey: 'transfer-key',
      reference: 'MOVE-1',
    });

    const adjustmentValues = AdjustStockFormSchema.parse({
      productId,
      warehouseId,
      quantity: '-1.25',
      reasonCode: 'DAMAGED',
      reference: '',
      notes: ' Broken ',
      occurredAt: '',
    });
    expect(buildAdjustStockBody(adjustmentValues, 'adjust-key')).toEqual({
      productId,
      warehouseId,
      quantity: -1.25,
      reasonCode: 'DAMAGED',
      idempotencyKey: 'adjust-key',
      notes: 'Broken',
    });

    const zeroResult = AdjustStockFormSchema.safeParse({
      productId,
      warehouseId,
      quantity: '0',
      reasonCode: 'DAMAGED',
      reference: '',
      notes: '',
      occurredAt: '',
    });
    expect(zeroResult.success).toBe(false);
  });

  it('validates and builds reversal bodies', () => {
    const missingReason = ReverseStockMovementFormSchema.safeParse({
      reason: '   ',
    });
    expect(missingReason.success).toBe(false);

    const values = ReverseStockMovementFormSchema.parse({
      reason: ' Entered twice ',
    });
    expect(buildReverseStockMovementBody(values, 'reverse-key')).toEqual({
      idempotencyKey: 'reverse-key',
      reason: 'Entered twice',
    });
  });

  it('formats deltas, movement types, and local date conversions', () => {
    expect(formatStockDelta('5')).toBe('+5');
    expect(formatStockDelta('-5')).toBe('-5');
    expect(formatStockDelta('0')).toBe('0');
    expect(movementTypeLabel('COUNT_ADJUSTMENT')).toBe('Count adjustment');

    const iso = datetimeLocalToIso('2026-01-02T10:30');
    expect(iso).toBe(new Date('2026-01-02T10:30').toISOString());
    expect(isoToDatetimeLocal(iso)).toBe('2026-01-02T10:30');
    expect(datetimeLocalToIso('')).toBeUndefined();
  });
});

describe('stock search params', () => {
  it('converts balance search params with defaults', () => {
    expect(stockBalancesSearchToQuery({})).toEqual({
      productId: undefined,
      warehouseId: undefined,
      page: 1,
      limit: DEFAULT_STOCK_PAGE_SIZE,
    });
    expect(
      stockBalancesSearchSchema.parse({ page: '2', productId: 'invalid' }),
    ).toEqual({ page: 2, productId: undefined });
  });

  it('converts movement filters with defaults and rejects invalid query values', () => {
    const iso = '2026-01-01T00:00:00.000Z';
    expect(
      stockMovementsSearchToQuery({
        from: iso,
        type: 'ISSUE',
        productId,
        page: 2,
      }),
    ).toEqual({
      from: iso,
      to: undefined,
      type: 'ISSUE',
      productId,
      warehouseId: undefined,
      page: 2,
      limit: DEFAULT_STOCK_PAGE_SIZE,
    });

    expect(
      stockMovementsSearchSchema.parse({
        from: 'not-a-date',
        type: 'NOPE',
        warehouseId: 'nope',
        page: '0',
      }),
    ).toEqual({
      from: undefined,
      to: undefined,
      type: undefined,
      productId: undefined,
      warehouseId: undefined,
      page: undefined,
    });
  });
});
