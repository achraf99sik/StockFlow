import { UnauthorizedException } from '@nestjs/common';
import type { JwtAuthUser } from './auth-request.types.js';

export interface OrganizationMemberContext {
  organizationId: string;
  memberId: string;
}

export function requireOrganizationContext(
  user: JwtAuthUser,
): OrganizationMemberContext {
  if (!user.organizationId || !user.memberId) {
    throw new UnauthorizedException(
      'An active organization context is required',
    );
  }
  return {
    organizationId: user.organizationId,
    memberId: user.memberId,
  };
}
