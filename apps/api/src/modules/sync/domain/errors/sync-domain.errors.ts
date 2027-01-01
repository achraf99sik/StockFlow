import {
  ConflictError,
  ForbiddenError,
  NotFoundError,
  ValidationError,
  resourceNotFoundCode,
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

class SyncNotFoundError extends NotFoundError {
  constructor(resource: string, details?: Record<string, unknown>) {
    super(
      resourceNotFoundCode('SYNC', resource),
      `${resource} was not found.`,
      { resource, ...details },
    );
  }
}

export class SyncDeviceNotFoundError extends SyncNotFoundError {
  constructor(deviceId: string) {
    super('Device', { deviceId });
  }
}

export class SyncConflictError extends ConflictError {
  constructor(
    message: string,
    details?: Record<string, unknown>,
    code = 'SYNC_CONFLICT',
  ) {
    super(code, message, details);
  }
}

export class SyncOperationNotConflictedError extends SyncConflictError {
  constructor(operationId: string, status?: string) {
    super(
      'Only a conflicted operation can be resolved.',
      { operationId, status },
      'SYNC_OPERATION_NOT_CONFLICTED',
    );
  }
}

export class SyncValidationError extends ValidationError {
  constructor(
    message: string,
    details?: Record<string, unknown>,
    code = 'SYNC_VALIDATION',
  ) {
    super(code, message, details);
  }
}

export class SyncPayloadValidationError extends SyncValidationError {
  constructor(
    field: string | undefined,
    message: string,
    code = 'SYNC_PAYLOAD_INVALID',
  ) {
    super(message, field ? { field } : undefined, code);
  }
}

export class SyncDuplicateOperationError extends SyncValidationError {
  constructor(operationId: string) {
    super(
      'Duplicate operation IDs are not allowed in a single request.',
      { operationId },
      'SYNC_DUPLICATE_OPERATION',
    );
  }
}

export class SyncOperationUnsupportedError extends SyncValidationError {
  constructor(details?: Record<string, unknown>) {
    super(
      'Only create stock movement operations are supported.',
      details,
      'SYNC_OPERATION_UNSUPPORTED',
    );
  }
}
