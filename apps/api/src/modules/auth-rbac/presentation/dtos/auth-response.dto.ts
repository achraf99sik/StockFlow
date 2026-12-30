import type {
  InferSchema,
  ActiveSessionSchema,
  AuthUserSchema,
  LoginResponseSchema,
  OrganizationMemberSummarySchema,
  OrganizationMembershipSchema,
  OrganizationRoleSummarySchema,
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
export type OrganizationMemberSummaryDto = InferSchema<
  typeof OrganizationMemberSummarySchema
>;
export type OrganizationRoleSummaryDto = InferSchema<
  typeof OrganizationRoleSummarySchema
>;
