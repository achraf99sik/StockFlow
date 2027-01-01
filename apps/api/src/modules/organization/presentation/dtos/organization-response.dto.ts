import type {
  InferSchema,
  OrganizationSchema,
  SwitchOrganizationResponseSchema,
} from '@stockflow/contracts';

export type OrganizationResponseDto = InferSchema<typeof OrganizationSchema>;
export type SwitchOrganizationResponseDto = InferSchema<
  typeof SwitchOrganizationResponseSchema
>;
