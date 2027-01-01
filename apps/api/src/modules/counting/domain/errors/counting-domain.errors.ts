import {
  ConflictError,
  ForbiddenError,
  NotFoundError,
  ValidationError,
  resourceNotFoundCode,
} from '@shared/errors/domain-error.js';

export class CountingPermissionDeniedError extends ForbiddenError {
  constructor(permissionKey: string) {
    super(
      'COUNTING_PERMISSION_DENIED',
      `Permission "${permissionKey}" is required.`,
      { permissionKey },
    );
  }
}

export class CountingNotFoundError extends NotFoundError {
  constructor(resource: string, details?: Record<string, unknown>) {
    super(
      resourceNotFoundCode('COUNTING', resource),
      `${resource} was not found.`,
      { resource, ...details },
    );
  }
}

export class CountingSessionNotFoundError extends CountingNotFoundError {
  constructor(sessionId?: string, activeOnly = false) {
    super(
      activeOnly ? 'Active inventory session' : 'Inventory session',
      sessionId ? { sessionId } : undefined,
    );
  }
}

export class CountingItemNotFoundError extends CountingNotFoundError {
  constructor(sessionId?: string, itemId?: string) {
    super('Active count item', { sessionId, itemId });
  }
}

export class CountingConflictError extends ConflictError {
  constructor(
    message: string,
    details?: Record<string, unknown>,
    code = 'COUNTING_CONFLICT',
  ) {
    super(code, message, details);
  }
}

export class CountingSessionStateConflictError extends CountingConflictError {
  constructor(
    sessionId: string,
    action: 'approve' | 'cancel' | 'record',
    status: string,
  ) {
    super(
      action === 'cancel'
        ? 'Only an active inventory session can be cancelled.'
        : action === 'record'
          ? 'Physical quantities can only be recorded for an active inventory session.'
          : 'The inventory session changed while it was being approved.',
      { sessionId, action, status },
      'COUNTING_SESSION_STATE_CONFLICT',
    );
  }
}

class CountingValidationError extends ValidationError {
  constructor(
    message: string,
    details?: Record<string, unknown>,
    code = 'COUNTING_VALIDATION',
  ) {
    super(code, message, details);
  }
}

export class CountingQuantityInvalidError extends CountingValidationError {
  constructor(quantity: number) {
    super(
      'Counted quantity cannot be negative.',
      { countedQuantity: quantity },
      'COUNTING_QUANTITY_INVALID',
    );
  }
}

export class CountingNameRequiredError extends CountingValidationError {
  constructor() {
    super(
      'A count name is required.',
      undefined,
      'COUNTING_NAME_REQUIRED',
    );
  }
}

export class CountingNegativeStockError extends CountingValidationError {
  constructor(input: {
    productId: string;
    warehouseId: string;
    requested: string;
    available: string;
  }) {
    super(
      'A count adjustment would make stock negative.',
      input,
      'COUNTING_NEGATIVE_STOCK',
    );
  }
}

