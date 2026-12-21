import {
  ConflictError,
  ForbiddenError,
  NotFoundError,
  ValidationError,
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
  constructor(resource: string) {
    super('INVENTORY_NOT_FOUND', `${resource} was not found.`, { resource });
  }
}

export class InventoryConflictError extends ConflictError {
  constructor(message: string, details?: Record<string, unknown>) {
    super('INVENTORY_CONFLICT', message, details);
  }
}

export class InventoryValidationError extends ValidationError {
  constructor(message: string, details?: Record<string, unknown>) {
    super('INVENTORY_VALIDATION', message, details);
  }
}
