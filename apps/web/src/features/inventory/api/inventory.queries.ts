import {
  apiContract,
  type AdjustmentReasonSchema,
  type ApiBodyOf,
  type ApiQueryOf,
  type ApiResponseOf,
  type InferSchema,
  type InventoryMovementSchema,
  type InventoryStockBalanceSchema,
  type StockMovementTypeSchema,
} from '@stockflow/contracts';
import {
  queryOptions,
  useMutation,
  useQueryClient,
} from '@tanstack/react-query';
import { catalogKeys } from '@catalog/api/catalog.queries.js';
import { api } from '@shared/api/index.js';

export type InventoryMovement = InferSchema<typeof InventoryMovementSchema>;
export type InventoryStockBalance = InferSchema<
  typeof InventoryStockBalanceSchema
>;
export type StockMovementType = InferSchema<typeof StockMovementTypeSchema>;
export type AdjustmentReason = InferSchema<typeof AdjustmentReasonSchema>;
export type InventoryBalancePage = ApiResponseOf<
  typeof apiContract.inventory.listBalances
>;
export type InventoryMovementPage = ApiResponseOf<
  typeof apiContract.inventory.listMovements
>;

export type StockBalancesQuery = ApiQueryOf<
  typeof apiContract.inventory.listBalances
>;
export type MovementHistoryQuery = ApiQueryOf<
  typeof apiContract.inventory.listMovements
>;
export type RecordReceiptBody = ApiBodyOf<
  typeof apiContract.inventory.recordReceipt
>;
export type RecordIssueBody = ApiBodyOf<
  typeof apiContract.inventory.recordIssue
>;
export type TransferStockBody = ApiBodyOf<
  typeof apiContract.inventory.transfer
>;
export type AdjustStockBody = ApiBodyOf<typeof apiContract.inventory.adjust>;
export type ReverseStockMovementBody = ApiBodyOf<
  typeof apiContract.inventory.reverse
>;

export const inventoryKeys = {
  all: ['inventory'] as const,
  balances: () => [...inventoryKeys.all, 'balances'] as const,
  balanceLists: () => [...inventoryKeys.balances(), 'list'] as const,
  balanceList: (filters: StockBalancesQuery) =>
    [...inventoryKeys.balanceLists(), filters] as const,
  lowStock: () => [...inventoryKeys.balances(), 'low-stock'] as const,
  movements: () => [...inventoryKeys.all, 'movements'] as const,
  movementLists: () => [...inventoryKeys.movements(), 'list'] as const,
  movementList: (filters: MovementHistoryQuery) =>
    [...inventoryKeys.movementLists(), filters] as const,
};

export const stockBalancesQueryOptions = (
  filters: StockBalancesQuery = {},
) =>
  queryOptions({
    queryKey: inventoryKeys.balanceList(filters),
    queryFn: ({ signal }) =>
      api.request(apiContract.inventory.listBalances, {
        query: filters,
        signal,
      }),
  });

export const lowStockQueryOptions = () =>
  queryOptions({
    queryKey: inventoryKeys.lowStock(),
    queryFn: ({ signal }) =>
      api.request(apiContract.inventory.listLowStock, { signal }),
  });

export const movementHistoryQueryOptions = (
  filters: MovementHistoryQuery = {},
) =>
  queryOptions({
    queryKey: inventoryKeys.movementList(filters),
    queryFn: ({ signal }) =>
      api.request(apiContract.inventory.listMovements, {
        query: filters,
        signal,
      }),
  });

function invalidateStockViews(
  queryClient: ReturnType<typeof useQueryClient>,
): Promise<unknown> {
  return Promise.all([
    queryClient.invalidateQueries({ queryKey: inventoryKeys.all }),
    queryClient.invalidateQueries({
      queryKey: catalogKeys.warehouseStockAll(),
    }),
  ]);
}

export function useRecordReceiptMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (body: RecordReceiptBody) =>
      api.request(apiContract.inventory.recordReceipt, { body }),
    onSuccess: async () => {
      await invalidateStockViews(queryClient);
    },
  });
}

export function useRecordIssueMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (body: RecordIssueBody) =>
      api.request(apiContract.inventory.recordIssue, { body }),
    onSuccess: async () => {
      await invalidateStockViews(queryClient);
    },
  });
}

export function useTransferStockMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (body: TransferStockBody) =>
      api.request(apiContract.inventory.transfer, { body }),
    onSuccess: async () => {
      await invalidateStockViews(queryClient);
    },
  });
}

export function useAdjustStockMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (body: AdjustStockBody) =>
      api.request(apiContract.inventory.adjust, { body }),
    onSuccess: async () => {
      await invalidateStockViews(queryClient);
    },
  });
}

export function useReverseStockMovementMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      movementId,
      body,
    }: {
      movementId: string;
      body: ReverseStockMovementBody;
    }) =>
      api.request(apiContract.inventory.reverse, {
        params: { movementId },
        body,
      }),
    onSuccess: async () => {
      await invalidateStockViews(queryClient);
    },
  });
}

export function useExportMovementsMutation() {
  return useMutation({
    mutationFn: (query: MovementHistoryQuery) =>
      api.request(apiContract.inventory.exportMovements, { query }),
  });
}
