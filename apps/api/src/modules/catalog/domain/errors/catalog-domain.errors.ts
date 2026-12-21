import {
  ConflictError,
  ForbiddenError,
  NotFoundError,
  ValidationError,
} from '@shared/errors/domain-error.js';

export class CatalogPermissionDeniedError extends ForbiddenError {
  constructor(permissionKey: string) {
    super(
      'CATALOG_PERMISSION_DENIED',
      `Permission "${permissionKey}" is required.`,
      { permissionKey },
    );
  }
}

export class CatalogNotFoundError extends NotFoundError {
  constructor(resource: string) {
    super('CATALOG_NOT_FOUND', `${resource} was not found.`, { resource });
  }
}

export class CatalogConflictError extends ConflictError {
  constructor(resource: string, details?: Record<string, unknown>) {
    super('CATALOG_CONFLICT', `${resource} already exists.`, details);
  }
}

export class CatalogValidationError extends ValidationError {
  constructor(message: string, details?: Record<string, unknown>) {
    super('CATALOG_VALIDATION', message, details);
  }
}
