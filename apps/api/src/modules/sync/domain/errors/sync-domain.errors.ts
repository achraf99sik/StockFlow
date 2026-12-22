import {
  ConflictError,
  ForbiddenError,
  NotFoundError,
  ValidationError,
} from '@shared/errors/domain-error.js';

export class SyncPermissionDeniedError extends ForbiddenError {
  constructor(permissionKey: string) {
    super(
      'SYNC_PERMISSION_DENIED',
      `Permission "${permissionKey}" is required.`,
      { permissionKey },
    );
  }
}

export class SyncNotFoundError extends NotFoundError {
  constructor(resource: string) {
    super('SYNC_NOT_FOUND', `${resource} was not found.`, { resource });
  }
}

export class SyncConflictError extends ConflictError {
  constructor(message: string) {
    super('SYNC_CONFLICT', message);
  }
}

export class SyncValidationError extends ValidationError {
  constructor(message: string) {
    super('SYNC_VALIDATION', message);
  }
}
