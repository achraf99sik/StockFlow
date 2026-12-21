import {
  ConflictError,
  ForbiddenError,
  NotFoundError,
  UnauthorizedError,
  ValidationError,
} from '@shared/errors/domain-error.js';

export class AuthOrganizationRequiredError extends ValidationError {
  constructor(organizationIds: string[]) {
    super('AUTH_ORGANIZATION_REQUIRED', 'Select an organization to continue.', {
      organizationIds,
    });
  }
}

export class AuthPermissionDeniedError extends ForbiddenError {
  constructor(permissionKey: string) {
    super(
      'AUTH_PERMISSION_DENIED',
      `Permission "${permissionKey}" is required.`,
      { permissionKey },
    );
  }
}

export class AuthSessionNotFoundError extends NotFoundError {
  constructor() {
    super('AUTH_SESSION_NOT_FOUND', 'The refresh session was not found.');
  }
}

export class AuthInvitationInvalidError extends UnauthorizedError {
  constructor() {
    super(
      'AUTH_INVITATION_INVALID',
      'The invitation is invalid, expired, or no longer available.',
    );
  }
}

export class AuthInvitationAlreadyAcceptedError extends ConflictError {
  constructor() {
    super(
      'AUTH_INVITATION_ALREADY_ACCEPTED',
      'The invitation has already been accepted.',
    );
  }
}

export class AuthPasswordResetInvalidError extends UnauthorizedError {
  constructor() {
    super(
      'AUTH_PASSWORD_RESET_INVALID',
      'The password reset token is invalid or expired.',
    );
  }
}
