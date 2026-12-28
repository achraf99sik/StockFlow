import type { AuthUserSchema, InferSchema } from '@stockflow/contracts';

export type RegisterResponseDto = InferSchema<typeof AuthUserSchema>;
