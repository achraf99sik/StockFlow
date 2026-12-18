import type { Request } from 'express';

export interface JwtAuthUser {
  /** Subject (user UUID) from JWT `sub` claim */
  userId: string;
  email?: string;
  organizationId?: string;
  memberId?: string;
}

export interface AuthenticatedRequest extends Request {
  requestId?: string;
  user?: JwtAuthUser;
}