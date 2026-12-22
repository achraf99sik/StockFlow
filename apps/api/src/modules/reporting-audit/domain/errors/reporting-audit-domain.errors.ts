import {
  ForbiddenError,
  NotFoundError,
  ValidationError,
} from '@shared/errors/domain-error.js';

export class ReportingPermissionDeniedError extends ForbiddenError {
  constructor(permissionKey: string) {
    super(
      'REPORTING_PERMISSION_DENIED',
      `Permission "${permissionKey}" is required.`,
      { permissionKey },
    );
  }
}

export class ReportingNotFoundError extends NotFoundError {
  constructor(resource: string) {
    super('REPORTING_NOT_FOUND', `${resource} was not found.`, { resource });
  }
}

export class ReportingValidationError extends ValidationError {
  constructor(message: string) {
    super('REPORTING_VALIDATION', message);
  }
}
