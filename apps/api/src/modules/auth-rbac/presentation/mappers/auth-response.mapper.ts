import type { AuthUserRecord } from '@auth-rbac/domain/ports/auth-rbac.repository.port.js';
import { RegisterResponseDto } from '../dtos/register-response.dto.js';

export function toRegisterResponseDto(user: AuthUserRecord): RegisterResponseDto {
  return {
    id: user.id,
    email: user.email,
    firstName: user.firstName,
    lastName: user.lastName,
    emailVerified: user.emailVerifiedAt !== null,
    createdAt: user.createdAt.toISOString(),
  };
}