import {
  InventoryIdempotencyKeyRequiredError,
  InventoryInvalidDateError,
  InventoryInvalidDateRangeError,
  InventoryQuantityError,
  InventoryValidationError,
} from '@inventory/domain/errors/inventory-domain.errors.js';
import {
  hasAtMostDecimals,
  isValidDate,
} from '@shared/validation/values.js';

export function validatePositiveQuantity(
  quantity: number,
  label: 'Receipt' | 'Issue' | 'Transfer',
): void {
  if (!Number.isFinite(quantity) || quantity <= 0) {
    throw new InventoryQuantityError(
      'INVENTORY_QUANTITY_NOT_POSITIVE',
      `${label} quantity must be greater than zero.`,
      { field: 'quantity', quantity },
    );
  }
  validateDecimalScale(quantity);
}

export function validateAdjustmentQuantity(quantity: number): void {
  if (!Number.isFinite(quantity)) {
    throw new InventoryQuantityError(
      'INVENTORY_QUANTITY_INVALID',
      'Adjustment quantity must be a finite number.',
      { field: 'quantity', quantity },
    );
  }
  if (quantity === 0) {
    throw new InventoryQuantityError(
      'INVENTORY_QUANTITY_ZERO',
      'Adjustment quantity cannot be zero.',
      { field: 'quantity' },
    );
  }
  validateDecimalScale(quantity);
}

export function validateMovementIdempotencyKey(idempotencyKey: string): void {
  if (!idempotencyKey.trim()) {
    throw new InventoryIdempotencyKeyRequiredError();
  }
}

export function validateMovementMetadata(input: {
  idempotencyKey: string;
  occurredAt?: Date;
}): void {
  validateMovementIdempotencyKey(input.idempotencyKey);
  if (!isValidDate(input.occurredAt)) {
    throw new InventoryValidationError(
      'Enter a valid occurrence date.',
      { field: 'occurredAt' },
      'INVENTORY_INVALID_DATE',
    );
  }
}

export function validateMovementDateRange(from?: Date, to?: Date): void {
  if (!isValidDate(from)) throw new InventoryInvalidDateError('from');
  if (!isValidDate(to)) throw new InventoryInvalidDateError('to');
  if (from && to && from.getTime() > to.getTime()) {
    throw new InventoryInvalidDateRangeError(from, to);
  }
}

function validateDecimalScale(quantity: number): void {
  if (!hasAtMostDecimals(quantity, 3)) {
    throw new InventoryQuantityError(
      'INVENTORY_QUANTITY_INVALID',
      'Quantity can have at most 3 decimal places.',
      { field: 'quantity', scale: 3 },
    );
  }
}
