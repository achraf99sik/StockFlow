import {
  apiContract,
  type ApiBodyOf,
  type ApiQueryOf,
  type InferSchema,
  type SynchronizePendingOperationsResponseSchema,
} from '@stockflow/contracts';
import {
  queryOptions,
  useMutation,
  useQueryClient,
} from '@tanstack/react-query';
import { catalogKeys } from '@catalog/api/catalog.queries.js';
import { inventoryKeys } from '@inventory/api/inventory.queries.js';
import { api } from '@shared/api/index.js';
import {
  applyPulledChanges,
  applyServerOperations,
  applySyncResults,
  ensureSyncMeta,
  getCachedOrganizationData,
  listLocalChanges,
  listLocalOperations,
  markFailedOperationsRetry,
  putLocalOperation,
  saveCachedOrganizationData,
  updateSyncMeta,
} from '../db/offline.db.js';
import {
  isPushableOperation,
  toSyncOperationRequest,
  type CachedData,
  type CachedOrganizationData,
  type LocalSyncChange,
  type LocalSyncOperation,
  type SyncMetaRecord,
  type SyncOperationResponse,
  type SyncStatusResponse,
} from '../model/sync.forms.js';

export type SyncStatusQuery = ApiQueryOf<
  typeof apiContract.sync.status
>;
export type ResolveSyncConflictBody = ApiBodyOf<
  typeof apiContract.sync.resolveConflict
>;
export type SyncSynchronizeResult = InferSchema<
  typeof SynchronizePendingOperationsResponseSchema
>['results'];
export type SyncResolveResult = SyncOperationResponse;
export type SyncPullChangesResult = InferSchema<
  typeof apiContract.sync.pullChanges.response
>;

export const syncKeys = {
  all: ['sync'] as const,
  meta: (organizationId: string) =>
    [...syncKeys.all, 'meta', organizationId] as const,
  operations: (organizationId: string) =>
    [...syncKeys.all, 'operations', organizationId] as const,
  cachedData: (organizationId: string) =>
    [...syncKeys.all, 'cached', organizationId] as const,
  localChanges: (organizationId: string) =>
    [...syncKeys.all, 'changes', organizationId] as const,
  statusForOrg: (organizationId: string) =>
    [...syncKeys.all, 'status', organizationId] as const,
  serverStatus: (organizationId: string, deviceId: string) =>
    [...syncKeys.statusForOrg(organizationId), deviceId] as const,
};

export const syncMetaQueryOptions = (organizationId: string) =>
  queryOptions({
    queryKey: syncKeys.meta(organizationId),
    queryFn: () => ensureSyncMeta(organizationId),
  });

export const localOperationsQueryOptions = (organizationId: string) =>
  queryOptions({
    queryKey: syncKeys.operations(organizationId),
    queryFn: () => listLocalOperations(organizationId),
  });

export const localCachedDataQueryOptions = (organizationId: string) =>
  queryOptions({
    queryKey: syncKeys.cachedData(organizationId),
    queryFn: () => getCachedOrganizationData(organizationId),
  });

export const localChangesQueryOptions = (organizationId: string) =>
  queryOptions({
    queryKey: syncKeys.localChanges(organizationId),
    queryFn: () => listLocalChanges(organizationId),
  });

export const serverSyncStatusQueryOptions = (
  organizationId: string,
  deviceId: string,
  enabled: boolean,
) =>
  queryOptions({
    queryKey: syncKeys.serverStatus(organizationId, deviceId),
    queryFn: ({ signal }) =>
      api.request(apiContract.sync.status, {
        query: { deviceId },
        signal,
      }),
    enabled: enabled && deviceId.length > 0,
  });

export function useQueueOfflineOperationMutation(organizationId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (operation: LocalSyncOperation) =>
      putLocalOperation(operation),
    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: syncKeys.operations(organizationId),
      });
    },
  });
}

export interface SynchronizeOfflineOperationsResult {
  deviceId: string;
  pushed: number;
  processed: boolean;
  results: SyncSynchronizeResult;
}

export function useSynchronizeOfflineOperationsMutation(
  organizationId: string,
) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (): Promise<SynchronizeOfflineOperationsResult> => {
      const meta = await ensureSyncMeta(organizationId);
      const localOperations = await listLocalOperations(organizationId);
      const pushable = localOperations.filter(isPushableOperation);
      let deviceRegistered = meta.deviceRegistered;

      if (pushable.length > 0) {
        const serverOperations = await api.request(
          apiContract.sync.recordOperations,
          {
            body: {
              deviceId: meta.deviceId,
              deviceName: meta.deviceName,
              ...(meta.platform ? { platform: meta.platform } : {}),
              operations: pushable.map(toSyncOperationRequest),
            },
          },
        );
        await applyServerOperations(organizationId, serverOperations);
        await updateSyncMeta(organizationId, { deviceRegistered: true });
        deviceRegistered = true;
      }

      if (!deviceRegistered) {
        return {
          deviceId: meta.deviceId,
          pushed: pushable.length,
          processed: false,
          results: [],
        };
      }

      const response = await api.request(apiContract.sync.synchronize, {
        body: { deviceId: meta.deviceId },
      });
      await applySyncResults(organizationId, response.results);
      await updateSyncMeta(organizationId, {
        lastSyncAt: new Date().toISOString(),
      });

      return {
        deviceId: meta.deviceId,
        pushed: pushable.length,
        processed: true,
        results: response.results,
      };
    },
    onSuccess: async (result) => {
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: syncKeys.operations(organizationId),
        }),
        queryClient.invalidateQueries({
          queryKey: syncKeys.meta(organizationId),
        }),
        queryClient.invalidateQueries({
          queryKey: syncKeys.statusForOrg(organizationId),
        }),
      ]);

      if (result.results.some((entry) => entry.status === 'ACCEPTED')) {
        await Promise.all([
          queryClient.invalidateQueries({ queryKey: inventoryKeys.all }),
          queryClient.invalidateQueries({
            queryKey: catalogKeys.warehouseStockAll(),
          }),
        ]);
      }
    },
    onError: async () => {
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: syncKeys.operations(organizationId),
        }),
        queryClient.invalidateQueries({
          queryKey: syncKeys.meta(organizationId),
        }),
        queryClient.invalidateQueries({
          queryKey: syncKeys.statusForOrg(organizationId),
        }),
      ]);
    },
  });
}

export function useRetryFailedSyncOperationsMutation(
  organizationId: string,
) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async () => {
      const meta = await ensureSyncMeta(organizationId);
      const response = await api.request(apiContract.sync.retryFailed, {
        body: { deviceId: meta.deviceId },
      });
      await markFailedOperationsRetry(organizationId);
      return response;
    },
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: syncKeys.operations(organizationId),
        }),
        queryClient.invalidateQueries({
          queryKey: syncKeys.statusForOrg(organizationId),
        }),
      ]);
    },
  });
}

export function useResolveSyncConflictMutation(organizationId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      operationId,
      resolution,
    }: {
      operationId: string;
      resolution: 'REJECTED' | 'RETRY';
    }) => {
      const operation = await api.request(apiContract.sync.resolveConflict, {
        params: { operationId },
        body: { resolution },
      });
      await applyServerOperations(organizationId, [operation]);
      return { operation, resolution };
    },
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: syncKeys.operations(organizationId),
        }),
        queryClient.invalidateQueries({
          queryKey: syncKeys.statusForOrg(organizationId),
        }),
      ]);
    },
  });
}

export function usePullSyncChangesMutation(organizationId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (afterSequence: string | null) => {
      const after = afterSequence ? Number(afterSequence) : 0;
      const response = await api.request(apiContract.sync.pullChanges, {
        query: {
          after: Number.isFinite(after) && after >= 0 ? after : 0,
          limit: 100,
        },
      });
      await applyPulledChanges(organizationId, {
        changes: response.changes,
        nextSequence: response.nextSequence,
      });
      return response;
    },
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: syncKeys.localChanges(organizationId),
        }),
        queryClient.invalidateQueries({
          queryKey: syncKeys.meta(organizationId),
        }),
        queryClient.invalidateQueries({ queryKey: inventoryKeys.all }),
        queryClient.invalidateQueries({
          queryKey: catalogKeys.warehouseStockAll(),
        }),
      ]);
    },
  });
}

export function useRefreshCachedDataMutation(organizationId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (): Promise<CachedData> => {
      const data = await api.request(apiContract.sync.cached);
      await saveCachedOrganizationData(organizationId, data);
      return data;
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: syncKeys.cachedData(organizationId),
      });
    },
  });
}

export type {
  CachedData,
  CachedOrganizationData,
  LocalSyncChange,
  LocalSyncOperation,
  SyncMetaRecord,
  SyncOperationResponse,
  SyncStatusResponse,
};
