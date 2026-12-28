import { z } from 'zod';

export const UUIDSchema = z.uuid();
export const DateTimeSchema = z.iso.datetime({ offset: true });
export const JsonRecordSchema = z.record(z.string(), z.unknown());
export const EmptySchema = z.void();

export const ApiErrorSchema = z
  .object({
    statusCode: z.number().int(),
    error: z.string(),
    code: z.string(),
    message: z.union([z.string(), z.array(z.string())]),
    details: JsonRecordSchema.optional(),
    requestId: z.string().optional(),
    timestamp: z.string(),
    path: z.string(),
  })
  .strict();

export const ProductUnitSchema = z.enum([
  'PIECE',
  'KILOGRAM',
  'GRAM',
  'LITER',
  'MILLILITER',
  'METER',
  'CENTIMETER',
  'BOX',
  'PACK',
  'PAIR',
  'DOZEN',
]);

export const AdjustmentReasonSchema = z.enum([
  'DAMAGED',
  'LOST',
  'FOUND',
  'CORRECTION',
  'OPENING_BALANCE',
  'OTHER',
]);

export const StockMovementTypeSchema = z.enum([
  'RECEIPT',
  'ISSUE',
  'TRANSFER',
  'ADJUSTMENT',
  'COUNT_ADJUSTMENT',
]);

export const SyncOperationTypeSchema = z.enum(['CREATE', 'UPDATE', 'DELETE']);
export const SyncEntityTypeSchema = z.enum([
  'PRODUCT',
  'CATEGORY',
  'WAREHOUSE',
  'STOCK_MOVEMENT',
  'INVENTORY_SESSION',
  'INVENTORY_ITEM',
]);
export const SyncStatusSchema = z.enum([
  'PENDING',
  'PROCESSING',
  'ACCEPTED',
  'REJECTED',
  'CONFLICT',
  'RETRY',
  'FAILED',
]);
export const ChangeTypeSchema = z.enum(['UPSERT', 'DELETE']);
export const CountingStatusSchema = z.enum([
  'DRAFT',
  'IN_PROGRESS',
  'COMPLETED',
  'CANCELLED',
]);
export const CatalogAvailabilitySchema = z.enum([
  'ACTIVE',
  'ARCHIVED',
  'ALL',
]);

export const AuthUserSchema = z
  .object({
    id: UUIDSchema,
    email: z.string().email(),
    firstName: z.string(),
    lastName: z.string(),
    emailVerified: z.boolean(),
    createdAt: DateTimeSchema,
  })
  .strict();

export const OrganizationMembershipSchema = z
  .object({
    organizationId: UUIDSchema,
    memberId: UUIDSchema,
    roles: z.array(z.string()),
    permissions: z.array(z.string()),
  })
  .strict();

export const RegisterRequestSchema = z
  .object({
    email: z.string().email().max(255),
    password: z.string().min(8).max(128),
    firstName: z.string().min(1).max(80),
    lastName: z.string().min(1).max(80),
  })
  .strict();

export const LoginRequestSchema = z
  .object({
    email: z.string().email().max(255),
    password: z.string().min(8).max(128),
    organizationId: UUIDSchema.optional(),
    deviceId: UUIDSchema.optional(),
  })
  .strict();

export const LoginResponseSchema = z
  .object({
    accessToken: z.string(),
    refreshToken: z.string().optional(),
    accessExpiresIn: z.number().int().positive(),
    user: AuthUserSchema,
    memberships: z.array(OrganizationMembershipSchema),
    organizationId: UUIDSchema.optional(),
    memberId: UUIDSchema.optional(),
    roles: z.array(z.string()).optional(),
  })
  .strict();

export const RefreshRequestSchema = z
  .object({ refreshToken: z.string().min(1) })
  .strict();

export const RefreshResponseSchema = z
  .object({
    accessToken: z.string(),
    refreshToken: z.string(),
    accessExpiresIn: z.number().int().positive(),
  })
  .strict();

export const ActiveSessionSchema = z
  .object({
    id: UUIDSchema,
    organizationId: UUIDSchema,
    deviceId: UUIDSchema.nullable(),
    expiresAt: DateTimeSchema,
    createdAt: DateTimeSchema,
    lastUsedAt: DateTimeSchema.nullable(),
  })
  .strict();

export const AcceptInvitationRequestSchema = z
  .object({ token: z.string().min(1) })
  .strict();

export const AcceptInvitationResponseSchema = z
  .object({
    organizationId: UUIDSchema,
    memberId: UUIDSchema,
  })
  .strict();

export const AssignRoleRequestSchema = z
  .object({ roleId: UUIDSchema })
  .strict();

export const SetRolePermissionsRequestSchema = z
  .object({
    permissionKeys: z.array(z.string()).min(1).refine(
      (values) => new Set(values).size === values.length,
      'permissionKeys must contain unique values',
    ),
  })
  .strict();

export const RequestPasswordResetRequestSchema = z
  .object({ email: z.string().email().max(255) })
  .strict();

export const ResetPasswordRequestSchema = z
  .object({
    token: z.string().min(1),
    password: z.string().min(8).max(128),
  })
  .strict();

export const OrganizationSchema = z
  .object({
    id: UUIDSchema,
    name: z.string(),
    slug: z.string(),
    timezone: z.string(),
    defaultCurrency: z.string().length(3),
    allowNegativeStock: z.boolean(),
    createdAt: DateTimeSchema,
    updatedAt: DateTimeSchema,
  })
  .strict();

export const CreateOrganizationRequestSchema = z
  .object({
    name: z.string().trim().min(2, 'Name must be at least 2 characters.').max(120),
    slug: z
      .string()
      .trim()
      .min(2, 'Slug must be at least 2 characters.')
      .max(64, 'Slug must be 64 characters or fewer.')
      .regex(
        /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
        'Use lowercase letters, numbers, and single hyphens only (e.g. my-org).',
      ),
    timezone: z.string().max(64).optional(),
    defaultCurrency: z
      .string()
      .regex(/^[A-Z]{3}$/, 'Use a 3-letter currency code (e.g. USD, MAD).')
      .optional(),
    allowNegativeStock: z.boolean().optional(),
  })
  .strict();

export const ConfigureOrganizationRequestSchema = z
  .object({
    name: z.string().min(2).max(120).optional(),
    timezone: z.string().max(64).optional(),
    defaultCurrency: z.string().regex(/^[A-Z]{3}$/).optional(),
    allowNegativeStock: z.boolean().optional(),
  })
  .strict();

export const SwitchOrganizationRequestSchema = z
  .object({ organizationId: UUIDSchema, deviceId: UUIDSchema.optional() })
  .strict();

export const SwitchOrganizationResponseSchema = z
  .object({
    accessToken: z.string(),
    refreshToken: z.string(),
    accessExpiresIn: z.number().int().positive(),
    organization: OrganizationSchema,
  })
  .strict();

export const CatalogCategorySchema = z
  .object({
    id: UUIDSchema,
    name: z.string(),
    description: z.string().nullable(),
    createdAt: DateTimeSchema,
    updatedAt: DateTimeSchema,
    deletedAt: DateTimeSchema.nullable(),
  })
  .strict();

export const CatalogBarcodeSchema = z
  .object({
    id: UUIDSchema,
    productId: UUIDSchema,
    barcode: z.string(),
    createdAt: DateTimeSchema,
  })
  .strict();

export const CatalogProductSchema = z
  .object({
    id: UUIDSchema,
    categoryId: UUIDSchema.nullable(),
    sku: z.string(),
    name: z.string(),
    description: z.string().nullable(),
    unit: ProductUnitSchema,
    reorderLevel: z.string().nullable(),
    unitCost: z.string().nullable(),
    isActive: z.boolean(),
    version: z.number().int(),
    createdAt: DateTimeSchema,
    updatedAt: DateTimeSchema,
    deletedAt: DateTimeSchema.nullable(),
    barcodes: z.array(CatalogBarcodeSchema),
  })
  .strict();

export const CatalogProductPageSchema = z
  .object({
    items: z.array(CatalogProductSchema),
    total: z.number().int().nonnegative(),
    page: z.number().int().positive(),
    limit: z.number().int().positive(),
  })
  .strict();

export const CatalogWarehouseSchema = z
  .object({
    id: UUIDSchema,
    code: z.string(),
    name: z.string(),
    description: z.string().nullable(),
    isActive: z.boolean(),
    createdAt: DateTimeSchema,
    updatedAt: DateTimeSchema,
    deletedAt: DateTimeSchema.nullable(),
  })
  .strict();

export const CatalogWarehouseStockSchema = z
  .object({
    id: UUIDSchema,
    productId: UUIDSchema,
    warehouseId: UUIDSchema,
    productSku: z.string(),
    productName: z.string(),
    productUnit: ProductUnitSchema,
    quantity: z.string(),
    version: z.number().int(),
    updatedAt: DateTimeSchema,
  })
  .strict();

export const CreateCategoryRequestSchema = z
  .object({
    name: z.string().min(1).max(200),
    description: z.string().max(2000).optional(),
  })
  .strict();

export const UpdateCategoryRequestSchema = z
  .object({
    name: z.string().min(1).max(200).optional(),
    description: z.string().max(2000).optional(),
  })
  .strict();

export const CreateWarehouseRequestSchema = z
  .object({
    code: z.string().min(1).max(100),
    name: z.string().min(1).max(200),
    description: z.string().max(2000).optional(),
  })
  .strict();

export const UpdateWarehouseRequestSchema = z
  .object({
    code: z.string().min(1).max(100).optional(),
    name: z.string().min(1).max(200).optional(),
    description: z.string().max(2000).optional(),
  })
  .strict();

export const CreateProductRequestSchema = z
  .object({
    categoryId: UUIDSchema.optional(),
    sku: z.string().min(1).max(100),
    name: z.string().min(1).max(200),
    description: z.string().max(2000).optional(),
    unit: ProductUnitSchema,
    reorderLevel: z.number().min(0).optional(),
    unitCost: z.number().min(0).optional(),
    isActive: z.boolean().optional(),
  })
  .strict();

export const UpdateProductRequestSchema = z
  .object({
    categoryId: UUIDSchema.nullable().optional(),
    sku: z.string().min(1).max(100).optional(),
    name: z.string().min(1).max(200).optional(),
    description: z.string().max(2000).nullable().optional(),
    unit: ProductUnitSchema.optional(),
    reorderLevel: z.number().min(0).nullable().optional(),
    unitCost: z.number().min(0).nullable().optional(),
    isActive: z.boolean().optional(),
  })
  .strict();

export const CreateBarcodeRequestSchema = z
  .object({ barcode: z.string().min(1).max(255) })
  .strict();

export const SearchProductsQuerySchema = z
  .object({
    query: z.string().max(200).optional(),
    categoryId: UUIDSchema.optional(),
    availability: CatalogAvailabilitySchema.optional(),
    page: z.coerce.number().int().min(1).optional(),
    limit: z.coerce.number().int().min(1).max(100).optional(),
  })
  .strict();

export const ImportProductsRequestSchema = z
  .object({
    csv: z.string().min(1).max(1_000_000),
  })
  .strict();

export const InventoryLedgerEntrySchema = z
  .object({
    id: UUIDSchema,
    productId: UUIDSchema,
    warehouseId: UUIDSchema,
    delta: z.string(),
    balanceAfter: z.string(),
    createdAt: DateTimeSchema,
  })
  .strict();

export const InventoryMovementSchema = z
  .object({
    id: UUIDSchema,
    createdByMemberId: UUIDSchema,
    reversalOfId: UUIDSchema.nullable(),
    reversedById: UUIDSchema.nullable(),
    type: StockMovementTypeSchema,
    reasonCode: AdjustmentReasonSchema.nullable(),
    reversalReason: z.string().nullable(),
    reference: z.string().nullable(),
    notes: z.string().nullable(),
    idempotencyKey: z.string(),
    occurredAt: DateTimeSchema,
    createdAt: DateTimeSchema,
    entries: z.array(InventoryLedgerEntrySchema),
  })
  .strict();

export const InventoryStockBalanceSchema = z
  .object({
    id: UUIDSchema,
    productId: UUIDSchema,
    warehouseId: UUIDSchema,
    productSku: z.string(),
    productName: z.string(),
    productUnit: z.string(),
    warehouseCode: z.string(),
    warehouseName: z.string(),
    quantity: z.string(),
    reorderLevel: z.string().nullable(),
    version: z.number().int(),
    updatedAt: DateTimeSchema,
  })
  .strict();

export const InventoryPageSchema = <T extends z.ZodType>(itemSchema: T) =>
  z
    .object({
      items: z.array(itemSchema),
      total: z.number().int().nonnegative(),
      page: z.number().int().positive(),
      limit: z.number().int().positive(),
    })
    .strict();

export const RecordStockReceiptRequestSchema = z
  .object({
    productId: UUIDSchema,
    warehouseId: UUIDSchema,
    quantity: z.number().min(0.001),
    idempotencyKey: z.string().min(1).max(255),
    reference: z.string().max(255).optional(),
    notes: z.string().max(2000).optional(),
    occurredAt: DateTimeSchema.optional(),
  })
  .strict();

export const RecordStockIssueRequestSchema = RecordStockReceiptRequestSchema;

export const TransferStockRequestSchema = z
  .object({
    productId: UUIDSchema,
    sourceWarehouseId: UUIDSchema,
    destinationWarehouseId: UUIDSchema,
    quantity: z.number().min(0.001),
    idempotencyKey: z.string().min(1).max(255),
    reference: z.string().max(255).optional(),
    notes: z.string().max(2000).optional(),
    occurredAt: DateTimeSchema.optional(),
  })
  .strict();

export const AdjustStockRequestSchema = z
  .object({
    productId: UUIDSchema,
    warehouseId: UUIDSchema,
    quantity: z.number(),
    reasonCode: AdjustmentReasonSchema,
    idempotencyKey: z.string().min(1).max(255),
    reference: z.string().max(255).optional(),
    notes: z.string().max(2000).optional(),
    occurredAt: DateTimeSchema.optional(),
  })
  .strict();

export const ReverseStockMovementRequestSchema = z
  .object({
    idempotencyKey: z.string().min(1).max(255),
    reason: z.string().min(1).max(2000),
  })
  .strict();

export const ViewStockBalancesQuerySchema = z
  .object({
    productId: UUIDSchema.optional(),
    warehouseId: UUIDSchema.optional(),
    page: z.coerce.number().int().min(1).optional(),
    limit: z.coerce.number().int().min(1).max(100).optional(),
  })
  .strict();

export const ViewMovementHistoryQuerySchema = z
  .object({
    from: DateTimeSchema.optional(),
    to: DateTimeSchema.optional(),
    type: StockMovementTypeSchema.optional(),
    productId: UUIDSchema.optional(),
    warehouseId: UUIDSchema.optional(),
    page: z.coerce.number().int().min(1).optional(),
    limit: z.coerce.number().int().min(1).max(100).optional(),
  })
  .strict();

export const CountingAttemptSchema = z
  .object({
    id: UUIDSchema,
    inventoryItemId: UUIDSchema,
    countedByMemberId: UUIDSchema,
    attemptNumber: z.number().int().positive(),
    countedQuantity: z.string(),
    notes: z.string().nullable(),
    isAccepted: z.boolean(),
    countedAt: DateTimeSchema,
  })
  .strict();

export const CountingItemSchema = z
  .object({
    id: UUIDSchema,
    productId: UUIDSchema,
    snapshotQuantity: z.string(),
    createdAt: DateTimeSchema,
    attempts: z.array(CountingAttemptSchema),
  })
  .strict();

export const CountingSessionSchema = z
  .object({
    id: UUIDSchema,
    warehouseId: UUIDSchema,
    createdByMemberId: UUIDSchema,
    completedByMemberId: UUIDSchema.nullable(),
    approvedByMemberId: UUIDSchema.nullable(),
    name: z.string(),
    status: CountingStatusSchema,
    startedAt: DateTimeSchema.nullable(),
    completedAt: DateTimeSchema.nullable(),
    approvedAt: DateTimeSchema.nullable(),
    cancelReason: z.string().nullable(),
    createdAt: DateTimeSchema,
    updatedAt: DateTimeSchema,
    items: z.array(CountingItemSchema),
  })
  .strict();

export const CountingDifferenceSchema = z
  .object({
    itemId: UUIDSchema,
    productId: UUIDSchema,
    snapshotQuantity: z.string(),
    countedQuantity: z.string(),
    difference: z.string(),
  })
  .strict();

export const StartInventoryCountRequestSchema = z
  .object({
    warehouseId: UUIDSchema,
    name: z.string().min(1).max(200),
  })
  .strict();

export const RecordPhysicalQuantitiesRequestSchema = z
  .object({
    itemId: UUIDSchema,
    countedQuantity: z.number().min(0),
    notes: z.string().max(2000).optional(),
  })
  .strict();

export const CancelInventoryCountRequestSchema = z
  .object({ reason: z.string().max(2000).optional() })
  .strict();

export const ViewPreviousCountsQuerySchema = z
  .object({
    warehouseId: UUIDSchema.optional(),
    page: z.coerce.number().int().min(1).optional(),
    limit: z.coerce.number().int().min(1).max(100).optional(),
  })
  .strict();

export const SyncOperationRequestSchema = z
  .object({
    operationId: UUIDSchema,
    operationType: SyncOperationTypeSchema,
    entityType: SyncEntityTypeSchema,
    entityId: UUIDSchema.optional(),
    payload: JsonRecordSchema,
    baseVersion: z.number().int().min(0).optional(),
    clientCreatedAt: DateTimeSchema.optional(),
  })
  .strict();

export const RecordOfflineOperationsRequestSchema = z
  .object({
    deviceId: UUIDSchema,
    deviceName: z.string().min(1).max(200),
    platform: z.string().max(100).optional(),
    operations: z.array(SyncOperationRequestSchema).min(1),
  })
  .strict();

export const SyncOperationResponseSchema = z
  .object({
    id: UUIDSchema,
    operationId: UUIDSchema,
    operationType: SyncOperationTypeSchema,
    entityType: SyncEntityTypeSchema,
    entityId: UUIDSchema.nullable(),
    status: SyncStatusSchema,
    attempts: z.number().int(),
    nextRetryAt: DateTimeSchema,
    createdAt: DateTimeSchema,
    processedAt: DateTimeSchema.nullable(),
    errorMessage: z.string().nullable(),
  })
  .strict();

export const SynchronizePendingOperationsRequestSchema = z
  .object({ deviceId: UUIDSchema })
  .strict();

export const SynchronizePendingOperationsResponseSchema = z
  .object({
    deviceId: UUIDSchema,
    results: z.array(
      z
        .object({
          operationId: UUIDSchema,
          status: z.enum(['ACCEPTED', 'REJECTED', 'CONFLICT', 'RETRY']),
          message: z.string().optional(),
          serverEntityId: UUIDSchema.optional(),
        })
        .strict(),
    ),
  })
  .strict();

export const SyncStatusResponseSchema = z
  .object({
    deviceId: UUIDSchema,
    lastSyncAt: DateTimeSchema.nullable(),
    counts: z.record(SyncStatusSchema, z.number().int().nonnegative()),
    pending: z.number().int().nonnegative(),
    retry: z.number().int().nonnegative(),
    conflicted: z.number().int().nonnegative(),
    failed: z.number().int().nonnegative(),
    accepted: z.number().int().nonnegative(),
  })
  .strict();

export const ResolveSynchronizationConflictRequestSchema = z
  .object({ resolution: z.enum(['REJECTED', 'RETRY']) })
  .strict();

export const RetryFailedOperationsRequestSchema = z
  .object({ deviceId: UUIDSchema })
  .strict();

export const PullChangesQuerySchema = z
  .object({
    after: z.coerce.number().int().min(0).optional(),
    limit: z.coerce.number().int().min(1).max(100).optional(),
  })
  .strict();

export const SyncChangeSchema = z
  .object({
    id: UUIDSchema,
    sequence: z.string(),
    entityType: SyncEntityTypeSchema,
    entityId: UUIDSchema,
    changeType: ChangeTypeSchema,
    payload: JsonRecordSchema.nullable(),
    createdAt: DateTimeSchema,
  })
  .strict();

export const CachedDataResponseSchema = z
  .object({
    products: z.array(CatalogProductSchema),
    warehouses: z.array(CatalogWarehouseSchema),
    stockBalances: z.array(InventoryStockBalanceSchema),
  })
  .strict();

export const DashboardSummarySchema = z
  .object({
    totalProducts: z.number().int().nonnegative(),
    activeProducts: z.number().int().nonnegative(),
    totalWarehouses: z.number().int().nonnegative(),
    activeWarehouses: z.number().int().nonnegative(),
    totalStockQuantity: z.string(),
    inventoryValue: z.string(),
    lowStockCount: z.number().int().nonnegative(),
    recentMovements: z.array(
      z
        .object({
          id: UUIDSchema,
          type: StockMovementTypeSchema,
          reference: z.string().nullable(),
          occurredAt: DateTimeSchema,
          createdByMemberId: UUIDSchema,
          createdByName: z.string(),
          entryCount: z.number().int().nonnegative(),
        })
        .strict(),
    ),
    stockDistribution: z.array(
      z
        .object({
          warehouseId: UUIDSchema,
          warehouseCode: z.string(),
          warehouseName: z.string(),
          quantity: z.string(),
        })
        .strict(),
    ),
  })
  .strict();

export const InventoryReportSchema = z
  .object({
    productId: UUIDSchema,
    productSku: z.string(),
    productName: z.string(),
    warehouseId: UUIDSchema,
    warehouseCode: z.string(),
    warehouseName: z.string(),
    quantity: z.string(),
    inventoryValue: z.string(),
    reorderLevel: z.string().nullable(),
    isLowStock: z.boolean(),
    updatedAt: DateTimeSchema,
  })
  .strict();

export const AuditLogSchema = z
  .object({
    id: UUIDSchema,
    memberId: UUIDSchema.nullable(),
    memberName: z.string().nullable(),
    requestId: z.string().nullable(),
    action: z.string(),
    entityType: z.string(),
    entityId: UUIDSchema.nullable(),
    before: JsonRecordSchema.nullable(),
    after: JsonRecordSchema.nullable(),
    metadata: JsonRecordSchema.nullable(),
    ipAddress: z.string().nullable(),
    userAgent: z.string().nullable(),
    createdAt: DateTimeSchema,
  })
  .strict();

export const ReportingPageSchema = <T extends z.ZodType>(itemSchema: T) =>
  z
    .object({
      items: z.array(itemSchema),
      total: z.number().int().nonnegative(),
      page: z.number().int().positive(),
      limit: z.number().int().positive(),
    })
    .strict();

export const ViewDashboardQuerySchema = z
  .object({
    warehouseId: UUIDSchema.optional(),
    from: DateTimeSchema.optional(),
    to: DateTimeSchema.optional(),
  })
  .strict();

export const ViewInventoryReportsQuerySchema = z
  .object({
    warehouseId: UUIDSchema.optional(),
    from: DateTimeSchema.optional(),
    to: DateTimeSchema.optional(),
    page: z.coerce.number().int().min(1).optional(),
    limit: z.coerce.number().int().min(1).max(100).optional(),
  })
  .strict();

export const ViewAuditHistoryQuerySchema = z
  .object({
    memberId: UUIDSchema.optional(),
    action: z.string().max(100).optional(),
    entityType: z.string().max(100).optional(),
    from: DateTimeSchema.optional(),
    to: DateTimeSchema.optional(),
    page: z.coerce.number().int().min(1).optional(),
    limit: z.coerce.number().int().min(1).max(100).optional(),
  })
  .strict();
