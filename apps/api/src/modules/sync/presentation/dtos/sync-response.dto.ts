import type {
  InferSchema,
  CachedDataResponseSchema,
  SyncChangeSchema,
  SyncOperationResponseSchema,
  SyncStatusResponseSchema,
} from '@stockflow/contracts';

export type CachedDataResponseDto = InferSchema<
  typeof CachedDataResponseSchema
>;
export type SyncOperationDtoResponse = InferSchema<
  typeof SyncOperationResponseSchema
>;
export type SyncStatusDto = InferSchema<typeof SyncStatusResponseSchema>;
export type SyncChangeDto = InferSchema<typeof SyncChangeSchema>;
