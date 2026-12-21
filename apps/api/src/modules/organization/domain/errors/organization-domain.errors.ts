import {
  ForbiddenError,
  NotFoundError,
  ValidationError,
} from '@shared/errors/domain-error.js';

export class OrganizationNotFoundError extends NotFoundError {
  constructor() {
    super('ORG_NOT_FOUND', 'The organization was not found.');
  }
}

export class OrganizationPermissionDeniedError extends ForbiddenError {
  constructor(permissionKey: string) {
    super(
      'ORG_PERMISSION_DENIED',
      `Permission "${permissionKey}" is required.`,
      { permissionKey },
    );
  }
}

export class OrganizationNameRequiredError extends ValidationError {
  constructor() {
    super('ORG_NAME_REQUIRED', 'Organization name cannot be empty.');
  }
}
