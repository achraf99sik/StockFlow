export const VERIFICATION_DISPATCH_PORT = Symbol('VERIFICATION_DISPATCH_PORT');

export interface VerificationDispatchPort {
  sendEmailVerification(userId: string, email: string): Promise<void>;
  sendPasswordReset(
    userId: string,
    email: string,
    token: string,
  ): Promise<void>;
}
