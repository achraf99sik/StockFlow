import { VerificationDispatchPort } from '@auth-rbac/domain/ports/verification-dispatch.port.js';
import { Injectable, Logger } from '@nestjs/common';

@Injectable()
export class NoopVerificationDispatchAdapter implements VerificationDispatchPort {
  private readonly logger = new Logger(NoopVerificationDispatchAdapter.name);

  async sendEmailVerification(userId: string, email: string): Promise<void> {
    this.logger.debug(
      `Verification email skipped (noop) for user=${userId} email=${email}`,
    );
  }

  async sendPasswordReset(
    userId: string,
    email: string,
    _token: string,
  ): Promise<void> {
    this.logger.debug(
      `Password reset email skipped (noop) for user=${userId} email=${email}`,
    );
  }
}
