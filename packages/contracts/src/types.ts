import type { z } from 'zod';
import type * as schemas from './schemas.js';

export type Page<T> = {
  items: T[];
  total: number;
  page: number;
  limit: number;
};

export type ZodSchema = z.ZodType;
export type InferSchema<T extends ZodSchema> = z.output<T>;

type Request<T extends ZodSchema> = InferSchema<T>;

export type RegisterRequest = Request<typeof schemas.RegisterRequestSchema>;
export type LoginRequest = Request<typeof schemas.LoginRequestSchema>;
export type RefreshRequest = Request<typeof schemas.RefreshRequestSchema>;
export type AcceptInvitationRequest = Request<
  typeof schemas.AcceptInvitationRequestSchema
>;
export type AssignRoleRequest = Request<typeof schemas.AssignRoleRequestSchema>;
export type SetRolePermissionsRequest = Request<
  typeof schemas.SetRolePermissionsRequestSchema
>;
export type RequestPasswordResetRequest = Request<
  typeof schemas.RequestPasswordResetRequestSchema
>;
export type ResetPasswordRequest = Request<
  typeof schemas.ResetPasswordRequestSchema
>;
export type CreateOrganizationRequest = Request<
  typeof schemas.CreateOrganizationRequestSchema
>;
export type ConfigureOrganizationRequest = Request<
  typeof schemas.ConfigureOrganizationRequestSchema
>;
export type SwitchOrganizationRequest = Request<
  typeof schemas.SwitchOrganizationRequestSchema
>;
export type CreateCategoryRequest = Request<
  typeof schemas.CreateCategoryRequestSchema
>;
export type UpdateCategoryRequest = Request<
  typeof schemas.UpdateCategoryRequestSchema
>;
export type CreateWarehouseRequest = Request<
  typeof schemas.CreateWarehouseRequestSchema
>;
export type UpdateWarehouseRequest = Request<
  typeof schemas.UpdateWarehouseRequestSchema
>;
export type CreateProductRequest = Request<
  typeof schemas.CreateProductRequestSchema
>;
export type UpdateProductRequest = Request<
  typeof schemas.UpdateProductRequestSchema
>;
export type CreateBarcodeRequest = Request<
  typeof schemas.CreateBarcodeRequestSchema
>;
export type SearchProductsQuery = Request<
  typeof schemas.SearchProductsQuerySchema
>;
export type ImportProductsRequest = Request<
  typeof schemas.ImportProductsRequestSchema
>;
export type RecordStockReceiptRequest = Request<
  typeof schemas.RecordStockReceiptRequestSchema
>;
export type RecordStockIssueRequest = Request<
  typeof schemas.RecordStockIssueRequestSchema
>;
export type TransferStockRequest = Request<
  typeof schemas.TransferStockRequestSchema
>;
export type AdjustStockRequest = Request<
  typeof schemas.AdjustStockRequestSchema
>;
export type ReverseStockMovementRequest = Request<
  typeof schemas.ReverseStockMovementRequestSchema
>;
export type ViewStockBalancesQuery = Request<
  typeof schemas.ViewStockBalancesQuerySchema
>;
export type ViewMovementHistoryQuery = Request<
  typeof schemas.ViewMovementHistoryQuerySchema
>;
export type ExportMovementHistoryQuery = Request<
  typeof schemas.ExportMovementHistoryQuerySchema
>;
export type StartInventoryCountRequest = Request<
  typeof schemas.StartInventoryCountRequestSchema
>;
export type RecordPhysicalQuantitiesRequest = Request<
  typeof schemas.RecordPhysicalQuantitiesRequestSchema
>;
export type CancelInventoryCountRequest = Request<
  typeof schemas.CancelInventoryCountRequestSchema
>;
export type ViewPreviousCountsQuery = Request<
  typeof schemas.ViewPreviousCountsQuerySchema
>;
export type RecordOfflineOperationsRequest = Request<
  typeof schemas.RecordOfflineOperationsRequestSchema
>;
export type SynchronizePendingOperationsRequest = Request<
  typeof schemas.SynchronizePendingOperationsRequestSchema
>;
export type ResolveSynchronizationConflictRequest = Request<
  typeof schemas.ResolveSynchronizationConflictRequestSchema
>;
export type RetryFailedOperationsRequest = Request<
  typeof schemas.RetryFailedOperationsRequestSchema
>;
export type InspectSynchronizationStatusQuery = Request<
  typeof schemas.InspectSynchronizationStatusQuerySchema
>;
export type PullChangesQuery = Request<typeof schemas.PullChangesQuerySchema>;
export type ViewDashboardQuery = Request<
  typeof schemas.ViewDashboardQuerySchema
>;
export type ViewInventoryReportsQuery = Request<
  typeof schemas.ViewInventoryReportsQuerySchema
>;
export type ExportInventoryReportQuery = Request<
  typeof schemas.ExportInventoryReportQuerySchema
>;
export type ViewAuditHistoryQuery = Request<
  typeof schemas.ViewAuditHistoryQuerySchema
>;
