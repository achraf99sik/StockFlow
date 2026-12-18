export interface AccessTokenClaims {
  /** Subject: User UUID */
  sub: string;
  /** JWT ID (for audit correlation / optional revocation) */
  jti: string;
  /** Token type discriminator */
  typ: 'access';
  /** Active Organization UUID (omitted before UC3 org selection / pre-org onboarding) */
  orgId?: string;
  /** Active OrganizationMember UUID within `orgId` */
  memberId?: string;
  /** Optional snapshot of role keys for UI hints only; never trust alone for authz */
  roles?: string[];
  /** Standard claims */
  iss: string;
  aud: string;
  iat: number;
  exp: number;
}

export interface RefreshTokenClaims {
  /** Subject: User UUID */
  sub: string;
  /** Matches RefreshSession.id */
  sid: string;
  /** Active Organization UUID bound to this session */
  orgId: string;
  /** Optional Device UUID for offline-sync clients */
  deviceId?: string;
  typ: 'refresh';
  iss: string;
  aud: string;
  iat: number;
  exp: number;
}