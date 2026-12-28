import type {
  InferSchema,
  CountingAttemptSchema,
  CountingDifferenceSchema,
  CountingItemSchema,
  CountingSessionSchema,
  Page,
} from '@stockflow/contracts';

export type CountingAttemptDto = InferSchema<typeof CountingAttemptSchema>;
export type CountingItemDto = InferSchema<typeof CountingItemSchema>;
export type CountingSessionDto = InferSchema<typeof CountingSessionSchema>;
export type CountingDifferenceDto = InferSchema<
  typeof CountingDifferenceSchema
>;
export type CountingPageDto = Page<CountingSessionDto>;
