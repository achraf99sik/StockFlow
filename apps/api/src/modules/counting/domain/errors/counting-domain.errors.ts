import {
  ConflictError,
  ForbiddenError,
  NotFoundError,
  ValidationError,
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
  constructor(resource: string) {
    super('COUNTING_NOT_FOUND', `${resource} was not found.`, { resource });
  }
}

export class CountingConflictError extends ConflictError {
  constructor(message: string) {
    super('COUNTING_CONFLICT', message);
  }
}

export class CountingValidationError extends ValidationError {
  constructor(message: string) {
    super('COUNTING_VALIDATION', message);
  }
}
