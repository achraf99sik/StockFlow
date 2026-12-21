export const PASSWORD_HASHER_PORT = Symbol('PASSWORD_HASHER_PORT');

export interface PasswordHasherPort {
  hash(plainText: string): Promise<string>;
  verify(plainText: string, encodedHash: string): Promise<boolean>;
}