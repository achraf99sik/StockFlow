import { z } from 'zod';
import * as schemas from './schemas.js';

export type HttpMethod = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
export type ContentType = 'application/json' | 'text/csv';

export interface EndpointRequest<TParams = unknown, TQuery = unknown, TBody = unknown> {
  params?: z.ZodType<TParams>;
  query?: z.ZodType<TQuery>;
  body?: z.ZodType<TBody>;
}

export interface EndpointContract<
  TParams = unknown,
  TQuery = unknown,
  TBody = unknown,
  TResponse = unknown,
> {
  method: HttpMethod;
  path: string;
  pathTemplate: string;
  request: EndpointRequest<TParams, TQuery, TBody>;
  response: z.ZodType<TResponse>;
  requiresAuth: boolean;
  successStatus: number;
  contentType: ContentType;
  buildPath: (params?: Record<string, string>) => string;
}

export interface EndpointOptions {
  requiresAuth?: boolean;
  successStatus?: number;
  contentType?: ContentType;
}

export type ApiParamsOf<TEndpoint extends EndpointContract> =
  NonNullable<TEndpoint['request']['params']> extends z.ZodType<infer TParams>
    ? TParams
    : never;

export type ApiQueryOf<TEndpoint extends EndpointContract> =
  NonNullable<TEndpoint['request']['query']> extends z.ZodType<infer TQuery>
    ? TQuery
    : never;

export type ApiBodyOf<TEndpoint extends EndpointContract> =
  NonNullable<TEndpoint['request']['body']> extends z.ZodType<infer TBody>
    ? TBody
    : never;

export type ApiResponseOf<TEndpoint extends EndpointContract> =
  z.infer<TEndpoint['response']>;

function defineEndpoint<TParams, TQuery, TBody, TResponse>(
  method: HttpMethod,
  pathTemplate: string,
  request: EndpointRequest<TParams, TQuery, TBody>,
  response: z.ZodType<TResponse>,
  options: EndpointOptions = {},
): EndpointContract<TParams, TQuery, TBody, TResponse> {
  return {
    method,
    path: pathTemplate,
    pathTemplate,
    request,
    response,
    requiresAuth: options.requiresAuth ?? true,
    successStatus:
      options.successStatus ?? ((response as z.ZodType) === schemas.EmptySchema ? 204 : 200),
    contentType: options.contentType ?? 'application/json',
    buildPath(params = {}) {
      return pathTemplate.replace(
        /:([A-Za-z][A-Za-z0-9]*)/g,
        (_match, key: string) => {
          const value = params[key];
          if (value === undefined) {
            throw new Error(`Missing path parameter: ${key}`);
          }
          return encodeURIComponent(value);
        },
      );
    },
  };
}

const organizationIdParams = z.object({
  organizationId: schemas.UUIDSchema,
});
const memberIdParams = z.object({
  memberId: schemas.UUIDSchema,
});
const roleIdParams = z.object({
  roleId: schemas.UUIDSchema,
});
const sessionIdParams = z.object({
  sessionId: schemas.UUIDSchema,
});
const categoryIdParams = z.object({
  categoryId: schemas.UUIDSchema,
});
const warehouseIdParams = z.object({
  warehouseId: schemas.UUIDSchema,
});
const productIdParams = z.object({
  productId: schemas.UUIDSchema,
});
const barcodeIdParams = z.object({
  productId: schemas.UUIDSchema,
  barcodeId: schemas.UUIDSchema,
});
const movementIdParams = z.object({
  movementId: schemas.UUIDSchema,
});
const operationIdParams = z.object({
  operationId: schemas.UUIDSchema,
});
const countItemParams = z.object({
  sessionId: schemas.UUIDSchema,
});

export const stockflowApiContract = {
  auth: {
    register: defineEndpoint(
      'POST',
      '/auth/register',
      { body: schemas.RegisterRequestSchema },
      schemas.AuthUserSchema,
      { requiresAuth: false, successStatus: 201 },
    ),
    login: defineEndpoint(
      'POST',
      '/auth/login',
      { body: schemas.LoginRequestSchema },
      schemas.LoginResponseSchema,
      { requiresAuth: false },
    ),
    refresh: defineEndpoint(
      'POST',
      '/auth/refresh',
      { body: schemas.RefreshRequestSchema },
      schemas.RefreshResponseSchema,
      { requiresAuth: false },
    ),
    logout: defineEndpoint(
      'POST',
      '/auth/logout',
      { body: schemas.RefreshRequestSchema },
      schemas.EmptySchema,
      { requiresAuth: false },
    ),
    listSessions: defineEndpoint(
      'GET',
      '/auth/sessions',
      {},
      z.array(schemas.ActiveSessionSchema),
    ),
    revokeSession: defineEndpoint(
      'DELETE',
      '/auth/sessions/:sessionId',
      { params: sessionIdParams },
      schemas.EmptySchema,
    ),
    acceptInvitation: defineEndpoint(
      'POST',
      '/auth/invitations/accept',
      { body: schemas.AcceptInvitationRequestSchema },
      schemas.AcceptInvitationResponseSchema,
    ),
    assignRole: defineEndpoint(
      'POST',
      '/auth/members/:memberId/roles',
      { params: memberIdParams, body: schemas.AssignRoleRequestSchema },
      schemas.EmptySchema,
    ),
    setRolePermissions: defineEndpoint(
      'PUT',
      '/auth/roles/:roleId/permissions',
      { params: roleIdParams, body: schemas.SetRolePermissionsRequestSchema },
      schemas.EmptySchema,
    ),
    suspendMember: defineEndpoint(
      'POST',
      '/auth/members/:memberId/suspend',
      { params: memberIdParams },
      schemas.EmptySchema,
    ),
    requestPasswordReset: defineEndpoint(
      'POST',
      '/auth/password-reset/request',
      { body: schemas.RequestPasswordResetRequestSchema },
      schemas.EmptySchema,
      { requiresAuth: false },
    ),
    resetPassword: defineEndpoint(
      'POST',
      '/auth/password-reset',
      { body: schemas.ResetPasswordRequestSchema },
      schemas.EmptySchema,
      { requiresAuth: false },
    ),
  },
  organizations: {
    create: defineEndpoint(
      'POST',
      '/organizations',
      { body: schemas.CreateOrganizationRequestSchema },
      schemas.OrganizationSchema,
      { successStatus: 201 },
    ),
    list: defineEndpoint(
      'GET',
      '/organizations',
      {},
      z.array(schemas.OrganizationSchema),
    ),
    configure: defineEndpoint(
      'PUT',
      '/organizations/:organizationId',
      { params: organizationIdParams, body: schemas.ConfigureOrganizationRequestSchema },
      schemas.OrganizationSchema,
    ),
    switch: defineEndpoint(
      'POST',
      '/organizations/switch',
      { body: schemas.SwitchOrganizationRequestSchema },
      schemas.SwitchOrganizationResponseSchema,
    ),
    deactivate: defineEndpoint(
      'DELETE',
      '/organizations/:organizationId',
      { params: organizationIdParams },
      schemas.EmptySchema,
    ),
  },
  catalog: {
    listCategories: defineEndpoint(
      'GET',
      '/catalog/categories',
      {},
      z.array(schemas.CatalogCategorySchema),
    ),
    createCategory: defineEndpoint(
      'POST',
      '/catalog/categories',
      { body: schemas.CreateCategoryRequestSchema },
      schemas.CatalogCategorySchema,
      { successStatus: 201 },
    ),
    updateCategory: defineEndpoint(
      'PUT',
      '/catalog/categories/:categoryId',
      { params: categoryIdParams, body: schemas.UpdateCategoryRequestSchema },
      schemas.CatalogCategorySchema,
    ),
    archiveCategory: defineEndpoint(
      'DELETE',
      '/catalog/categories/:categoryId',
      { params: categoryIdParams },
      schemas.EmptySchema,
    ),
    listWarehouses: defineEndpoint(
      'GET',
      '/catalog/warehouses',
      {},
      z.array(schemas.CatalogWarehouseSchema),
    ),
    createWarehouse: defineEndpoint(
      'POST',
      '/catalog/warehouses',
      { body: schemas.CreateWarehouseRequestSchema },
      schemas.CatalogWarehouseSchema,
      { successStatus: 201 },
    ),
    findWarehouse: defineEndpoint(
      'GET',
      '/catalog/warehouses/:warehouseId',
      { params: warehouseIdParams },
      schemas.CatalogWarehouseSchema,
    ),
    updateWarehouse: defineEndpoint(
      'PUT',
      '/catalog/warehouses/:warehouseId',
      { params: warehouseIdParams, body: schemas.UpdateWarehouseRequestSchema },
      schemas.CatalogWarehouseSchema,
    ),
    archiveWarehouse: defineEndpoint(
      'DELETE',
      '/catalog/warehouses/:warehouseId',
      { params: warehouseIdParams },
      schemas.EmptySchema,
    ),
    listWarehouseStock: defineEndpoint(
      'GET',
      '/catalog/warehouses/:warehouseId/stock',
      { params: warehouseIdParams },
      z.array(schemas.CatalogWarehouseStockSchema),
    ),
    listWarehouseProducts: defineEndpoint(
      'GET',
      '/catalog/warehouses/:warehouseId/products',
      { params: warehouseIdParams },
      z.array(schemas.CatalogWarehouseStockSchema),
    ),
    searchProducts: defineEndpoint(
      'GET',
      '/catalog/products',
      { query: schemas.SearchProductsQuerySchema },
      schemas.CatalogProductPageSchema,
    ),
    findProduct: defineEndpoint(
      'GET',
      '/catalog/products/:productId',
      { params: productIdParams },
      schemas.CatalogProductSchema,
    ),
    createProduct: defineEndpoint(
      'POST',
      '/catalog/products',
      { body: schemas.CreateProductRequestSchema },
      schemas.CatalogProductSchema,
      { successStatus: 201 },
    ),
    updateProduct: defineEndpoint(
      'PUT',
      '/catalog/products/:productId',
      { params: productIdParams, body: schemas.UpdateProductRequestSchema },
      schemas.CatalogProductSchema,
    ),
    archiveProduct: defineEndpoint(
      'DELETE',
      '/catalog/products/:productId',
      { params: productIdParams },
      schemas.EmptySchema,
    ),
    listBarcodes: defineEndpoint(
      'GET',
      '/catalog/products/:productId/barcodes',
      { params: productIdParams },
      z.array(schemas.CatalogBarcodeSchema),
    ),
    createBarcode: defineEndpoint(
      'POST',
      '/catalog/products/:productId/barcodes',
      { params: productIdParams, body: schemas.CreateBarcodeRequestSchema },
      schemas.CatalogBarcodeSchema,
      { successStatus: 201 },
    ),
    deleteBarcode: defineEndpoint(
      'DELETE',
      '/catalog/products/:productId/barcodes/:barcodeId',
      { params: barcodeIdParams },
      schemas.EmptySchema,
    ),
    importProducts: defineEndpoint(
      'POST',
      '/catalog/products/import',
      { body: schemas.ImportProductsRequestSchema },
      z.object({ imported: z.number().int().nonnegative() }).strict(),
    ),
  },
  inventory: {
    recordReceipt: defineEndpoint(
      'POST',
      '/inventory/receipts',
      { body: schemas.RecordStockReceiptRequestSchema },
      schemas.InventoryMovementSchema,
      { successStatus: 201 },
    ),
    recordIssue: defineEndpoint(
      'POST',
      '/inventory/issues',
      { body: schemas.RecordStockIssueRequestSchema },
      schemas.InventoryMovementSchema,
      { successStatus: 201 },
    ),
    transfer: defineEndpoint(
      'POST',
      '/inventory/transfers',
      { body: schemas.TransferStockRequestSchema },
      schemas.InventoryMovementSchema,
      { successStatus: 201 },
    ),
    adjust: defineEndpoint(
      'POST',
      '/inventory/adjustments',
      { body: schemas.AdjustStockRequestSchema },
      schemas.InventoryMovementSchema,
      { successStatus: 201 },
    ),
    reverse: defineEndpoint(
      'POST',
      '/inventory/movements/:movementId/reverse',
      { params: movementIdParams, body: schemas.ReverseStockMovementRequestSchema },
      schemas.InventoryMovementSchema,
      { successStatus: 201 },
    ),
    listBalances: defineEndpoint(
      'GET',
      '/inventory/balances',
      { query: schemas.ViewStockBalancesQuerySchema },
      schemas.InventoryPageSchema(schemas.InventoryStockBalanceSchema),
    ),
    listLowStock: defineEndpoint(
      'GET',
      '/inventory/balances/low-stock',
      {},
      z.array(schemas.InventoryStockBalanceSchema),
    ),
    listMovements: defineEndpoint(
      'GET',
      '/inventory/movements',
      { query: schemas.ViewMovementHistoryQuerySchema },
      schemas.InventoryPageSchema(schemas.InventoryMovementSchema),
    ),
    exportMovements: defineEndpoint(
      'GET',
      '/inventory/movements/export',
      { query: schemas.ViewMovementHistoryQuerySchema },
      z.string(),
      { contentType: 'text/csv' },
    ),
  },
  counting: {
    start: defineEndpoint(
      'POST',
      '/inventory-counts',
      { body: schemas.StartInventoryCountRequestSchema },
      schemas.CountingSessionSchema,
      { successStatus: 201 },
    ),
    record: defineEndpoint(
      'POST',
      '/inventory-counts/:sessionId/items',
      { params: countItemParams, body: schemas.RecordPhysicalQuantitiesRequestSchema },
      schemas.CountingAttemptSchema,
      { successStatus: 201 },
    ),
    review: defineEndpoint(
      'GET',
      '/inventory-counts/:sessionId/differences',
      { params: sessionIdParams },
      z.array(schemas.CountingDifferenceSchema),
    ),
    approve: defineEndpoint(
      'POST',
      '/inventory-counts/:sessionId/approve',
      { params: sessionIdParams },
      schemas.CountingSessionSchema,
    ),
    cancel: defineEndpoint(
      'DELETE',
      '/inventory-counts/:sessionId',
      { params: sessionIdParams, body: schemas.CancelInventoryCountRequestSchema },
      schemas.EmptySchema,
    ),
    previous: defineEndpoint(
      'GET',
      '/inventory-counts',
      { query: schemas.ViewPreviousCountsQuerySchema },
      schemas.ReportingPageSchema(schemas.CountingSessionSchema),
    ),
  },
  sync: {
    cached: defineEndpoint(
      'GET',
      '/sync/cached',
      {},
      schemas.CachedDataResponseSchema,
    ),
    recordOperations: defineEndpoint(
      'POST',
      '/sync/operations',
      { body: schemas.RecordOfflineOperationsRequestSchema },
      z.array(schemas.SyncOperationResponseSchema),
      { successStatus: 201 },
    ),
    synchronize: defineEndpoint(
      'POST',
      '/sync/synchronize',
      { body: schemas.SynchronizePendingOperationsRequestSchema },
      schemas.SynchronizePendingOperationsResponseSchema,
    ),
    status: defineEndpoint(
      'GET',
      '/sync/status',
      {
        query: z.strictObject(
          { deviceId: schemas.UUIDSchema },
          'Query parameters are invalid or contain unsupported fields.',
        ),
      },
      schemas.SyncStatusResponseSchema,
    ),
    resolveConflict: defineEndpoint(
      'POST',
      '/sync/operations/:operationId/resolve',
      { params: operationIdParams, body: schemas.ResolveSynchronizationConflictRequestSchema },
      schemas.SyncOperationResponseSchema,
    ),
    retryFailed: defineEndpoint(
      'POST',
      '/sync/retry',
      { body: schemas.RetryFailedOperationsRequestSchema },
      z.object({ retried: z.number().int().nonnegative() }).strict(),
    ),
    pullChanges: defineEndpoint(
      'GET',
      '/sync/changes',
      { query: schemas.PullChangesQuerySchema },
      z.object({ changes: z.array(schemas.SyncChangeSchema), nextSequence: z.string() }).strict(),
    ),
  },
  reporting: {
    dashboard: defineEndpoint(
      'GET',
      '/reporting/dashboard',
      { query: schemas.ViewDashboardQuerySchema },
      schemas.DashboardSummarySchema,
    ),
    inventory: defineEndpoint(
      'GET',
      '/reporting/inventory',
      { query: schemas.ViewInventoryReportsQuerySchema },
      schemas.ReportingPageSchema(schemas.InventoryReportSchema),
    ),
    exportInventory: defineEndpoint(
      'GET',
      '/reporting/inventory/export',
      {
        query: z.strictObject(
          {
            warehouseId: schemas.UUIDSchema.optional(),
            from: schemas.DateTimeSchema.optional(),
            to: schemas.DateTimeSchema.optional(),
          },
          'Query parameters are invalid or contain unsupported fields.',
        ),
      },
      z.string(),
      { contentType: 'text/csv' },
    ),
    audit: defineEndpoint(
      'GET',
      '/reporting/audit',
      { query: schemas.ViewAuditHistoryQuerySchema },
      schemas.ReportingPageSchema(schemas.AuditLogSchema),
    ),
  },
} as const;

export type StockflowApiContract = typeof stockflowApiContract;
export const apiContract = stockflowApiContract;