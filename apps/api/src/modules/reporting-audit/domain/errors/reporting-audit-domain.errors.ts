import {
  ForbiddenError,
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

class ReportingValidationError extends ValidationError {
  constructor(
    message: string,
    details?: Record<string, unknown>,
    code = 'REPORTING_VALIDATION',
  ) {
    super(code, message, details);
  }
}

export class ReportingInvalidDateRangeError extends ReportingValidationError {
  constructor(from: Date, to: Date) {
    super(
      'End date must be on or after start date.',
      { from: from.toISOString(), to: to.toISOString() },
      'REPORTING_INVALID_DATE_RANGE',
    );
  }
}

export class ReportingInvalidDateError extends ReportingValidationError {
  constructor(field: 'from' | 'to') {
    super(
      `The "${field}" date is invalid.`,
      { field },
      'REPORTING_INVALID_DATE',
    );
  }
}
