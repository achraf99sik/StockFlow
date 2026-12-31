import {
  ConflictError,
  ForbiddenError,
  NotFoundError,
  ValidationError,
  resourceNotFoundCode,
} from '@shared/errors/domain-error.js';

export class InventoryPermissionDeniedError extends ForbiddenError {
  constructor(permissionKey: string) {
    super(
      'INVENTORY_PERMISSION_DENIED',
      `Permission "${permissionKey}" is required.`,
      { permissionKey },
    );
  }
}

export class InventoryNotFoundError extends NotFoundError {
  constructor(
    resource: string,
    details?: Record<string, unknown>,
    code?: string,
  ) {
    super(
      code ?? resourceNotFoundCode('INVENTORY', resource),
      `${resource} was not found.`,
      { resource, ...details },
    );
  }
}

export class InventoryProductNotFoundError extends InventoryNotFoundError {
  constructor(productId?: string) {
    super(
      'Active product',
      productId ? { productId } : undefined,
      'INVENTORY_PRODUCT_NOT_FOUND',
    );
  }
}

export class InventoryWarehouseNotFoundError extends InventoryNotFoundError {
  constructor(warehouseId?: string) {
    super(
      'Active warehouse',
      warehouseId ? { warehouseId } : undefined,
      'INVENTORY_WAREHOUSE_NOT_FOUND',
    );
  }
}

export class InventoryMovementNotFoundError extends InventoryNotFoundError {
  constructor(movementId?: string) {
    super(
      'Stock movement',
      movementId ? { movementId } : undefined,
      'INVENTORY_MOVEMENT_NOT_FOUND',
    );
  }
}

export class InventoryStockBalanceNotFoundError extends InventoryNotFoundError {
  constructor(details?: { productId?: string; warehouseId?: string }) {
    super('Stock balance', details, 'INVENTORY_STOCK_BALANCE_NOT_FOUND');
  }
}

export class InventoryConflictError extends ConflictError {
  constructor(
    message: string,
    details?: Record<string, unknown>,
    code = 'INVENTORY_CONFLICT',
  ) {
    super(code, message, details);
  }
}

export class InventoryIdempotencyConflictError extends InventoryConflictError {
  constructor(idempotencyKey: string) {
    super(
      'The idempotency key was already used with a different payload.',
      { idempotencyKey },
      'INVENTORY_IDEMPOTENCY_CONFLICT',
    );
  }
}

export class InventoryReversalNotAllowedError extends InventoryConflictError {
  constructor(movementId: string, reason: 'already_reversed' | 'reversal_movement') {
    super(
      'This stock movement cannot be reversed.',
      { movementId, reason },
      'INVENTORY_REVERSAL_NOT_ALLOWED',
    );
  }
}

export class InventoryValidationError extends ValidationError {
  constructor(
    message: string,
    details?: Record<string, unknown>,
    code = 'INVENTORY_VALIDATION',
  ) {
    super(code, message, details);
  }
}

export class InventoryQuantityError extends InventoryValidationError {
  constructor(
    code:
      | 'INVENTORY_QUANTITY_NOT_POSITIVE'
      | 'INVENTORY_QUANTITY_ZERO'
      | 'INVENTORY_QUANTITY_INVALID',
    message: string,
    details?: Record<string, unknown>,
  ) {
    super(message, details, code);
  }
}

export class InventoryInsufficientStockError extends InventoryValidationError {
  constructor(input: {
    productId: string;
    warehouseId: string;
    requested: string;
    available: string;
  }) {
    super(
      'Insufficient stock for this movement.',
      input,
      'INVENTORY_INSUFFICIENT_STOCK',
    );
  }
}

export class InventorySameWarehouseTransferError extends InventoryValidationError {
  constructor(warehouseId: string) {
    super(
      'Source and destination warehouses must be different.',
      { warehouseId },
      'INVENTORY_TRANSFER_SAME_WAREHOUSE',
    );
  }
}

export class InventoryIdempotencyKeyRequiredError extends InventoryValidationError {
  constructor() {
    super(
      'An idempotency key is required.',
      undefined,
      'INVENTORY_IDEMPOTENCY_KEY_REQUIRED',
    );
  }
}

export class InventoryReversalReasonRequiredError extends InventoryValidationError {
  constructor() {
    super(
      'A reversal reason is required.',
      undefined,
      'INVENTORY_REVERSAL_REASON_REQUIRED',
    );
  }
}

export class InventoryInvalidDateRangeError extends InventoryValidationError {
  constructor(from: Date, to: Date) {
    super(
      'End date must be on or after start date.',
      { from: from.toISOString(), to: to.toISOString() },
      'INVENTORY_INVALID_DATE_RANGE',
    );
  }
}

export class InventoryInvalidDateError extends InventoryValidationError {
  constructor(field: 'from' | 'to') {
    super(
      `The "${field}" date is invalid.`,
      { field },
      'INVENTORY_INVALID_DATE',
    );
  }
}

export class InventoryEntryValidationError extends InventoryValidationError {
  constructor(
    code:
      | 'INVENTORY_ENTRIES_REQUIRED'
      | 'INVENTORY_DUPLICATE_ENTRY'
      | 'INVENTORY_INVALID_DELTA',
    message: string,
    details?: Record<string, unknown>,
  ) {
    super(message, details, code);
  }
}
