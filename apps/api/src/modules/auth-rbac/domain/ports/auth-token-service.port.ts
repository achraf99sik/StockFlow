export const AUTH_TOKEN_SERVICE_PORT = Symbol('AUTH_TOKEN_SERVICE_PORT');

export interface AccessTokenInput {
  userId: string;
  organizationId?: string;
  memberId?: string;
  roles?: string[];
}

export interface RefreshTokenInput {
  userId: string;
  sessionId: string;
  organizationId: string;
  deviceId?: string;
}

export interface RefreshTokenPayload {
  sub: string;
  sid: string;
  orgId: string;
  deviceId?: string;
  typ: 'refresh';
  iss: string;
  aud: string;
  iat: number;
  exp: number;
}

export interface AuthTokenServicePort {
  issueAccessToken(input: AccessTokenInput): string;
  issueRefreshToken(input: RefreshTokenInput): string;
  verifyRefreshToken(token: string): RefreshTokenPayload;
}
