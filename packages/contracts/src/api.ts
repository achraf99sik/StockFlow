import { z } from 'zod';
import * as schemas from './schemas.js';

export type HttpMethod = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
export type ContentType = 'application/json' | 'text/csv';

export interface EndpointRequest<
  TParams = unknown,
  TQuery = unknown,
  TBody = unknown,
> {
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

export type ApiResponseOf<TEndpoint extends EndpointContract> = z.infer<
  TEndpoint['response']
>;

function defineEndpoint<TParams, TQuery, TBody, TResponse>(
  method: HttpMethod,
  path: string,
  request: EndpointRequest<TParams, TQuery, TBody>,
  response: z.ZodType<TResponse>,
  options: EndpointOptions = {},
): EndpointContract<TParams, TQuery, TBody, TResponse> {
  return {
    method,
    path,
    request,
    response,
    requiresAuth: options.requiresAuth ?? true,
    successStatus:
      options.successStatus ??
      ((response as z.ZodType) === schemas.EmptySchema ? 204 : 200),
    contentType: options.contentType ?? 'application/json',
    buildPath(params = {}) {
      return path.replace(/:([A-Za-z][A-Za-z0-9]*)/g, (_match, key: string) => {
        const value = params[key];
        if (value === undefined) {
          throw new Error(`Missing path parameter: ${key}`);
        }
        return encodeURIComponent(value);
      });
    },
  };
}

function endpointFor(method: HttpMethod) {
  return <
    TParams = unknown,
    TQuery = unknown,
    TBody = unknown,
    TResponse = unknown,
  >(
    path: string,
    response: z.ZodType<TResponse>,
    request: EndpointRequest<TParams, TQuery, TBody> = {},
    options: EndpointOptions = {},
  ): EndpointContract<TParams, TQuery, TBody, TResponse> =>
    defineEndpoint(method, path, request, response, options);
}

const get = endpointFor('GET');
const post = endpointFor('POST');
const put = endpointFor('PUT');
const del = endpointFor('DELETE');

const uuidParam = <const Key extends string>(key: Key) =>
  z.object({ [key]: schemas.UUIDSchema } as Record<
    Key,
    typeof schemas.UUIDSchema
  >);

const organizationIdParams = uuidParam('organizationId');
const memberIdParams = uuidParam('memberId');
const roleIdParams = uuidParam('roleId');
const sessionIdParams = uuidParam('sessionId');
const categoryIdParams = uuidParam('categoryId');
const warehouseIdParams = uuidParam('warehouseId');
const productIdParams = uuidParam('productId');
const barcodeIdParams = z.object({
  productId: schemas.UUIDSchema,
  barcodeId: schemas.UUIDSchema,
});
const movementIdParams = uuidParam('movementId');
const operationIdParams = uuidParam('operationId');

export const stockflowApiContract = {
  auth: {
    register: post(
      '/auth/register',
      schemas.AuthUserSchema,
      { body: schemas.RegisterRequestSchema },
      { requiresAuth: false, successStatus: 201 },
    ),
    login: post(
      '/auth/login',
      schemas.LoginResponseSchema,
      { body: schemas.LoginRequestSchema },
      { requiresAuth: false },
    ),
    refresh: post(
      '/auth/refresh',
      schemas.RefreshResponseSchema,
      { body: schemas.RefreshRequestSchema },
      { requiresAuth: false },
    ),
    logout: post(
      '/auth/logout',
      schemas.EmptySchema,
      { body: schemas.RefreshRequestSchema },
      { requiresAuth: false },
    ),
    listSessions: get('/auth/sessions', z.array(schemas.ActiveSessionSchema)),
    revokeSession: del('/auth/sessions/:sessionId', schemas.EmptySchema, {
      params: sessionIdParams,
    }),
    acceptInvitation: post(
      '/auth/invitations/accept',
      schemas.AcceptInvitationResponseSchema,
      { body: schemas.AcceptInvitationRequestSchema },
    ),
    listMembers: get(
      '/auth/members',
      z.array(schemas.OrganizationMemberSummarySchema),
    ),
    listRoles: get(
      '/auth/roles',
      z.array(schemas.OrganizationRoleSummarySchema),
    ),
    assignRole: post('/auth/members/:memberId/roles', schemas.EmptySchema, {
      params: memberIdParams,
      body: schemas.AssignRoleRequestSchema,
    }),
    setRolePermissions: put(
      '/auth/roles/:roleId/permissions',
      schemas.EmptySchema,
      {
        params: roleIdParams,
        body: schemas.SetRolePermissionsRequestSchema,
      },
    ),
    suspendMember: post(
      '/auth/members/:memberId/suspend',
      schemas.EmptySchema,
      { params: memberIdParams },
    ),
    requestPasswordReset: post(
      '/auth/password-reset/request',
      schemas.EmptySchema,
      { body: schemas.RequestPasswordResetRequestSchema },
      { requiresAuth: false },
    ),
    resetPassword: post(
      '/auth/password-reset',
      schemas.EmptySchema,
      { body: schemas.ResetPasswordRequestSchema },
      { requiresAuth: false },
    ),
  },
  organizations: {
    create: post(
      '/organizations',
      schemas.OrganizationSchema,
      { body: schemas.CreateOrganizationRequestSchema },
      { successStatus: 201 },
    ),
    list: get('/organizations', z.array(schemas.OrganizationSchema)),
    configure: put(
      '/organizations/:organizationId',
      schemas.OrganizationSchema,
      {
        params: organizationIdParams,
        body: schemas.ConfigureOrganizationRequestSchema,
      },
    ),
    switch: post(
      '/organizations/switch',
      schemas.SwitchOrganizationResponseSchema,
      { body: schemas.SwitchOrganizationRequestSchema },
    ),
    deactivate: del('/organizations/:organizationId', schemas.EmptySchema, {
      params: organizationIdParams,
    }),
  },
  catalog: {
    listCategories: get(
      '/catalog/categories',
      z.array(schemas.CatalogCategorySchema),
    ),
    createCategory: post(
      '/catalog/categories',
      schemas.CatalogCategorySchema,
      { body: schemas.CreateCategoryRequestSchema },
      { successStatus: 201 },
    ),
    updateCategory: put(
      '/catalog/categories/:categoryId',
      schemas.CatalogCategorySchema,
      {
        params: categoryIdParams,
        body: schemas.UpdateCategoryRequestSchema,
      },
    ),
    archiveCategory: del(
      '/catalog/categories/:categoryId',
      schemas.EmptySchema,
      { params: categoryIdParams },
    ),
    listWarehouses: get(
      '/catalog/warehouses',
      z.array(schemas.CatalogWarehouseSchema),
    ),
    createWarehouse: post(
      '/catalog/warehouses',
      schemas.CatalogWarehouseSchema,
      { body: schemas.CreateWarehouseRequestSchema },
      { successStatus: 201 },
    ),
    findWarehouse: get(
      '/catalog/warehouses/:warehouseId',
      schemas.CatalogWarehouseSchema,
      { params: warehouseIdParams },
    ),
    updateWarehouse: put(
      '/catalog/warehouses/:warehouseId',
      schemas.CatalogWarehouseSchema,
      {
        params: warehouseIdParams,
        body: schemas.UpdateWarehouseRequestSchema,
      },
    ),
    archiveWarehouse: del(
      '/catalog/warehouses/:warehouseId',
      schemas.EmptySchema,
      { params: warehouseIdParams },
    ),
    listWarehouseStock: get(
      '/catalog/warehouses/:warehouseId/stock',
      z.array(schemas.CatalogWarehouseStockSchema),
      { params: warehouseIdParams },
    ),
    searchProducts: get('/catalog/products', schemas.CatalogProductPageSchema, {
      query: schemas.SearchProductsQuerySchema,
    }),
    findProduct: get(
      '/catalog/products/:productId',
      schemas.CatalogProductSchema,
      { params: productIdParams },
    ),
    createProduct: post(
      '/catalog/products',
      schemas.CatalogProductSchema,
      { body: schemas.CreateProductRequestSchema },
      { successStatus: 201 },
    ),
    updateProduct: put(
      '/catalog/products/:productId',
      schemas.CatalogProductSchema,
      {
        params: productIdParams,
        body: schemas.UpdateProductRequestSchema,
      },
    ),
    archiveProduct: del('/catalog/products/:productId', schemas.EmptySchema, {
      params: productIdParams,
    }),
    listBarcodes: get(
      '/catalog/products/:productId/barcodes',
      z.array(schemas.CatalogBarcodeSchema),
      { params: productIdParams },
    ),
    createBarcode: post(
      '/catalog/products/:productId/barcodes',
      schemas.CatalogBarcodeSchema,
      {
        params: productIdParams,
        body: schemas.CreateBarcodeRequestSchema,
      },
      { successStatus: 201 },
    ),
    deleteBarcode: del(
      '/catalog/products/:productId/barcodes/:barcodeId',
      schemas.EmptySchema,
      { params: barcodeIdParams },
    ),
    importProducts: post(
      '/catalog/products/import',
      schemas.ImportProductsResponseSchema,
      { body: schemas.ImportProductsRequestSchema },
    ),
  },
  inventory: {
    recordReceipt: post(
      '/inventory/receipts',
      schemas.InventoryMovementSchema,
      { body: schemas.RecordStockReceiptRequestSchema },
      { successStatus: 201 },
    ),
    recordIssue: post(
      '/inventory/issues',
      schemas.InventoryMovementSchema,
      { body: schemas.RecordStockIssueRequestSchema },
      { successStatus: 201 },
    ),
    transfer: post(
      '/inventory/transfers',
      schemas.InventoryMovementSchema,
      { body: schemas.TransferStockRequestSchema },
      { successStatus: 201 },
    ),
    adjust: post(
      '/inventory/adjustments',
      schemas.InventoryMovementSchema,
      { body: schemas.AdjustStockRequestSchema },
      { successStatus: 201 },
    ),
    reverse: post(
      '/inventory/movements/:movementId/reverse',
      schemas.InventoryMovementSchema,
      {
        params: movementIdParams,
        body: schemas.ReverseStockMovementRequestSchema,
      },
      { successStatus: 201 },
    ),
    listBalances: get(
      '/inventory/balances',
      schemas.InventoryPageSchema(schemas.InventoryStockBalanceSchema),
      { query: schemas.ViewStockBalancesQuerySchema },
    ),
    listLowStock: get(
      '/inventory/balances/low-stock',
      z.array(schemas.InventoryStockBalanceSchema),
    ),
    listMovements: get(
      '/inventory/movements',
      schemas.InventoryPageSchema(schemas.InventoryMovementSchema),
      { query: schemas.ViewMovementHistoryQuerySchema },
    ),
    exportMovements: get(
      '/inventory/movements/export',
      z.string(),
      { query: schemas.ViewMovementHistoryQuerySchema },
      { contentType: 'text/csv' },
    ),
  },
  counting: {
    start: post(
      '/inventory-counts',
      schemas.CountingSessionSchema,
      { body: schemas.StartInventoryCountRequestSchema },
      { successStatus: 201 },
    ),
    record: post(
      '/inventory-counts/:sessionId/items',
      schemas.CountingAttemptSchema,
      {
        params: sessionIdParams,
        body: schemas.RecordPhysicalQuantitiesRequestSchema,
      },
      { successStatus: 201 },
    ),
    review: get(
      '/inventory-counts/:sessionId/differences',
      z.array(schemas.CountingDifferenceSchema),
      { params: sessionIdParams },
    ),
    approve: post(
      '/inventory-counts/:sessionId/approve',
      schemas.CountingSessionSchema,
      { params: sessionIdParams },
    ),
    cancel: del('/inventory-counts/:sessionId', schemas.EmptySchema, {
      params: sessionIdParams,
      body: schemas.CancelInventoryCountRequestSchema,
    }),
    previous: get(
      '/inventory-counts',
      schemas.ReportingPageSchema(schemas.CountingSessionSchema),
      { query: schemas.ViewPreviousCountsQuerySchema },
    ),
  },
  sync: {
    cached: get('/sync/cached', schemas.CachedDataResponseSchema),
    recordOperations: post(
      '/sync/operations',
      z.array(schemas.SyncOperationResponseSchema),
      { body: schemas.RecordOfflineOperationsRequestSchema },
      { successStatus: 201 },
    ),
    synchronize: post(
      '/sync/synchronize',
      schemas.SynchronizePendingOperationsResponseSchema,
      { body: schemas.SynchronizePendingOperationsRequestSchema },
    ),
    status: get('/sync/status', schemas.SyncStatusResponseSchema, {
      query: schemas.InspectSynchronizationStatusQuerySchema,
    }),
    resolveConflict: post(
      '/sync/operations/:operationId/resolve',
      schemas.SyncOperationResponseSchema,
      {
        params: operationIdParams,
        body: schemas.ResolveSynchronizationConflictRequestSchema,
      },
    ),
    retryFailed: post(
      '/sync/retry',
      schemas.RetryFailedOperationsResponseSchema,
      { body: schemas.RetryFailedOperationsRequestSchema },
    ),
    pullChanges: get('/sync/changes', schemas.PullChangesResponseSchema, {
      query: schemas.PullChangesQuerySchema,
    }),
  },
  reporting: {
    dashboard: get('/reporting/dashboard', schemas.DashboardSummarySchema, {
      query: schemas.ViewDashboardQuerySchema,
    }),
    inventory: get(
      '/reporting/inventory',
      schemas.ReportingPageSchema(schemas.InventoryReportSchema),
      { query: schemas.ViewInventoryReportsQuerySchema },
    ),
    exportInventory: get(
      '/reporting/inventory/export',
      z.string(),
      { query: schemas.ViewDashboardQuerySchema },
      { contentType: 'text/csv' },
    ),
    audit: get(
      '/reporting/audit',
      schemas.ReportingPageSchema(schemas.AuditLogSchema),
      { query: schemas.ViewAuditHistoryQuerySchema },
    ),
  },
} as const;

export type StockflowApiContract = typeof stockflowApiContract;
export const apiContract = stockflowApiContract;
