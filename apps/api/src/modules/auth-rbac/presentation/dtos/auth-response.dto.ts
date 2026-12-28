import type {
  InferSchema,
  ActiveSessionSchema,
  AuthUserSchema,
  LoginResponseSchema,
  OrganizationMembershipSchema,
  RefreshResponseSchema,
} from '@stockflow/contracts';

export type AuthUserDto = InferSchema<typeof AuthUserSchema>;
export type OrganizationMembershipDto = InferSchema<
  typeof OrganizationMembershipSchema
>;
export type LoginResponseDto = InferSchema<typeof LoginResponseSchema>;
export type RefreshSessionResponseDto = InferSchema<
  typeof RefreshResponseSchema
>;
export type ActiveSessionDto = InferSchema<typeof ActiveSessionSchema>;
