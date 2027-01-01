import {
  ConflictError,
  ForbiddenError,
  NotFoundError,
  ValidationError,
  resourceNotFoundCode,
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
  constructor(resource: string, details?: Record<string, unknown>) {
    super(
      resourceNotFoundCode('CATALOG', resource),
      `${resource} was not found.`,
      { resource, ...details },
    );
  }
}

export class CatalogConflictError extends ConflictError {
  constructor(
    resource: string,
    details?: Record<string, unknown>,
    code?: string,
  ) {
    super(
      code ?? resourceNotFoundCode('CATALOG', resource, 'ALREADY_EXISTS'),
      `${resource} already exists.`,
      { resource, ...details },
    );
  }
}

export class CatalogValidationError extends ValidationError {
  constructor(
    message: string,
    details?: Record<string, unknown>,
    code = 'CATALOG_VALIDATION',
  ) {
    super(code, message, details);
  }
}
