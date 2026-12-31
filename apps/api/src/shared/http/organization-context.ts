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
    throw new UnauthorizedException({
      code: 'ORG_CONTEXT_REQUIRED',
      message: 'An active organization context is required',
      details: {
        hasOrganizationId: Boolean(user.organizationId),
        hasMemberId: Boolean(user.memberId),
      },
    });
  }
  return {
    organizationId: user.organizationId,
    memberId: user.memberId,
  };
}
