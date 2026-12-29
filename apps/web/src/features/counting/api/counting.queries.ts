import {
  apiContract,
  type ApiBodyOf,
  type ApiQueryOf,
  type ApiResponseOf,
  type CountingAttemptSchema,
  type CountingDifferenceSchema,
  type CountingSessionSchema,
  type CountingStatusSchema,
  type InferSchema,
} from '@stockflow/contracts';
import {
  queryOptions,
  useMutation,
  useQueryClient,
} from '@tanstack/react-query';
import { catalogKeys } from '@catalog/api/catalog.queries.js';
import { inventoryKeys } from '@inventory/api/inventory.queries.js';
import { api } from '@shared/api/index.js';

export type CountingSession = InferSchema<typeof CountingSessionSchema>;
export type CountingAttempt = InferSchema<typeof CountingAttemptSchema>;
export type CountingDifference = InferSchema<typeof CountingDifferenceSchema>;
export type CountingStatus = InferSchema<typeof CountingStatusSchema>;
export type PreviousCountsPage = ApiResponseOf<
  typeof apiContract.counting.previous
>;
export type PreviousCountsQuery = ApiQueryOf<
  typeof apiContract.counting.previous
>;
export type StartInventoryCountBody = ApiBodyOf<
  typeof apiContract.counting.start
>;
export type RecordPhysicalQuantitiesBody = ApiBodyOf<
  typeof apiContract.counting.record
>;
export type CancelInventoryCountBody = ApiBodyOf<
  typeof apiContract.counting.cancel
>;

export const countingKeys = {
  all: ['counting'] as const,
  previous: () => [...countingKeys.all, 'previous'] as const,
  previousLists: () => [...countingKeys.previous(), 'list'] as const,
  previousList: (filters: PreviousCountsQuery) =>
    [...countingKeys.previousLists(), filters] as const,
  sessions: () => [...countingKeys.all, 'session'] as const,
  differences: (sessionId: string) =>
    [...countingKeys.sessions(), sessionId, 'differences'] as const,
};

export const previousCountsQueryOptions = (
  filters: PreviousCountsQuery = {},
) =>
  queryOptions({
    queryKey: countingKeys.previousList(filters),
    queryFn: ({ signal }) =>
      api.request(apiContract.counting.previous, {
        query: filters,
        signal,
      }),
  });

export const countDifferencesQueryOptions = (sessionId: string) =>
  queryOptions({
    queryKey: countingKeys.differences(sessionId),
    queryFn: ({ signal }) =>
      api.request(apiContract.counting.review, {
        params: { sessionId },
        signal,
      }),
  });

function invalidatePostedStock(
  queryClient: ReturnType<typeof useQueryClient>,
): Promise<unknown> {
  return Promise.all([
    queryClient.invalidateQueries({ queryKey: countingKeys.all }),
    queryClient.invalidateQueries({ queryKey: inventoryKeys.all }),
    queryClient.invalidateQueries({
      queryKey: catalogKeys.warehouseStockAll(),
    }),
  ]);
}

export function useStartInventoryCountMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (body: StartInventoryCountBody) =>
      api.request(apiContract.counting.start, { body }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: countingKeys.all });
    },
  });
}

export function useRecordPhysicalQuantityMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      sessionId,
      body,
    }: {
      sessionId: string;
      body: RecordPhysicalQuantitiesBody;
    }) =>
      api.request(apiContract.counting.record, {
        params: { sessionId },
        body,
      }),
    onSuccess: async (_attempt, variables) => {
      await queryClient.invalidateQueries({
        queryKey: countingKeys.differences(variables.sessionId),
      });
    },
  });
}

export function useApproveInventoryCountMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ sessionId }: { sessionId: string }) =>
      api.request(apiContract.counting.approve, {
        params: { sessionId },
      }),
    onSuccess: async () => {
      await invalidatePostedStock(queryClient);
    },
  });
}

export function useCancelInventoryCountMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      sessionId,
      body,
    }: {
      sessionId: string;
      body: CancelInventoryCountBody;
    }) =>
      api.request(apiContract.counting.cancel, {
        params: { sessionId },
        body,
      }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: countingKeys.all });
    },
  });
}
