export const AUTH_RBAC_REPOSITORY_PORT = Symbol('AUTH_RBAC_REPOSITORY_PORT');

export interface CreateAuthUserInput {
  email: string;
  passwordHash: string;
  firstName: string;
  lastName: string;
}

export interface AuthUserRecord {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  emailVerifiedAt: Date | null;
  isActive: boolean;
  createdAt: Date;
}
export interface AuthRbacRepositoryPort {
  existsUserByEmail(email: string): Promise<boolean>;
  createUser(input: CreateAuthUserInput): Promise<AuthUserRecord>;
}