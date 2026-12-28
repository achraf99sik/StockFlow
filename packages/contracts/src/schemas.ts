import { z } from 'zod';

const requestObject =
  (message: string) =>
  <T extends z.ZodRawShape>(shape: T) =>
    z.strictObject(shape, message);

export const UUIDSchema = z.uuid('Must be a valid identifier.');
export const DateTimeSchema = z.iso.datetime({
  offset: true,
  error: 'Enter a valid date and time.',
});
export const JsonRecordSchema = z.record(
  z.string(),
  z.unknown(),
  'Must be an object.',
);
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

export const ProductUnitSchema = z.enum(
  [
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
  ],
  'Choose a valid unit of measure.',
);

export const AdjustmentReasonSchema = z.enum(
  ['DAMAGED', 'LOST', 'FOUND', 'CORRECTION', 'OPENING_BALANCE', 'OTHER'],
  'Choose a valid adjustment reason.',
);

export const StockMovementTypeSchema = z.enum(
  ['RECEIPT', 'ISSUE', 'TRANSFER', 'ADJUSTMENT', 'COUNT_ADJUSTMENT'],
  'Choose a valid stock movement type.',
);

export const SyncOperationTypeSchema = z.enum(
  ['CREATE', 'UPDATE', 'DELETE'],
  'Choose a valid operation type.',
);
export const SyncEntityTypeSchema = z.enum(
  [
    'PRODUCT',
    'CATEGORY',
    'WAREHOUSE',
    'STOCK_MOVEMENT',
    'INVENTORY_SESSION',
    'INVENTORY_ITEM',
  ],
  'Choose a valid entity type.',
);
export const SyncStatusSchema = z.enum(
  [
    'PENDING',
    'PROCESSING',
    'ACCEPTED',
    'REJECTED',
    'CONFLICT',
    'RETRY',
    'FAILED',
  ],
  'Unknown synchronization status.',
);
export const ChangeTypeSchema = z.enum(
  ['UPSERT', 'DELETE'],
  'Invalid change type.',
);
export const CountingStatusSchema = z.enum(
  ['DRAFT', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED'],
  'Unknown inventory count status.',
);
export const CatalogAvailabilitySchema = z.enum(
  ['ACTIVE', 'ARCHIVED', 'ALL'],
  'Choose ACTIVE, ARCHIVED, or ALL.',
);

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

export const RegisterRequestSchema = requestObject(
  'Request body is invalid or contains unsupported fields.',
)({
  email: z
    .string('Email is required.')
    .email('Enter a valid email address.')
    .max(255, 'Email must be 255 characters or fewer.'),
  password: z
    .string('Password is required.')
    .min(8, 'Password must be at least 8 characters.')
    .max(128, 'Password must be 128 characters or fewer.'),
  firstName: z
    .string('First name is required.')
    .min(1, 'First name is required.')
    .max(80, 'First name must be 80 characters or fewer.'),
  lastName: z
    .string('Last name is required.')
    .min(1, 'Last name is required.')
    .max(80, 'Last name must be 80 characters or fewer.'),
});

export const LoginRequestSchema = requestObject(
  'Request body is invalid or contains unsupported fields.',
)({
  email: z
    .string('Email is required.')
    .email('Enter a valid email address.')
    .max(255, 'Email must be 255 characters or fewer.'),
  password: z
    .string('Password is required.')
    .min(8, 'Password must be at least 8 characters.')
    .max(128, 'Password must be 128 characters or fewer.'),
  organizationId: UUIDSchema.optional(),
  deviceId: UUIDSchema.optional(),
});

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

export const RefreshRequestSchema = requestObject(
  'Request body is invalid or contains unsupported fields.',
)({
  refreshToken: z
    .string('Refresh token is required.')
    .min(1, 'Refresh token is required.'),
});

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

export const AcceptInvitationRequestSchema = requestObject(
  'Request body is invalid or contains unsupported fields.',
)({
  token: z
    .string('Invitation token is required.')
    .min(1, 'Invitation token is required.'),
});

export const AcceptInvitationResponseSchema = z
  .object({
    organizationId: UUIDSchema,
    memberId: UUIDSchema,
  })
  .strict();

export const AssignRoleRequestSchema = requestObject(
  'Request body is invalid or contains unsupported fields.',
)({ roleId: UUIDSchema });

export const SetRolePermissionsRequestSchema = requestObject(
  'Request body is invalid or contains unsupported fields.',
)({
  permissionKeys: z
    .array(
      z.string('Each permission key must be text.'),
      'Permissions must be a list.',
    )
    .min(1, 'Select at least one permission.')
    .refine(
      (values) => new Set(values).size === values.length,
      'Permission keys must be unique.',
    ),
});

export const RequestPasswordResetRequestSchema = requestObject(
  'Request body is invalid or contains unsupported fields.',
)({
  email: z
    .string('Email is required.')
    .email('Enter a valid email address.')
    .max(255, 'Email must be 255 characters or fewer.'),
});

export const ResetPasswordRequestSchema = requestObject(
  'Request body is invalid or contains unsupported fields.',
)({
  token: z
    .string('Reset token is required.')
    .min(1, 'Reset token is required.'),
  password: z
    .string('Password is required.')
    .min(8, 'Password must be at least 8 characters.')
    .max(128, 'Password must be 128 characters or fewer.'),
});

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

export const CreateOrganizationRequestSchema = requestObject(
  'Request body is invalid or contains unsupported fields.',
)({
  name: z
    .string('Name is required.')
    .trim()
    .min(2, 'Name must be at least 2 characters.')
    .max(120, 'Name must be 120 characters or fewer.'),
  slug: z
    .string('Slug is required.')
    .trim()
    .min(2, 'Slug must be at least 2 characters.')
    .max(64, 'Slug must be 64 characters or fewer.')
    .regex(
      /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
      'Use lowercase letters, numbers, and single hyphens only (for example my-org).',
    ),
  timezone: z
    .string('Timezone must be text.')
    .max(64, 'Timezone must be 64 characters or fewer.')
    .optional(),
  defaultCurrency: z
    .string('Currency must be text.')
    .regex(
      /^[A-Z]{3}$/,
      'Use a 3-letter currency code (for example USD or MAD).',
    )
    .optional(),
  allowNegativeStock: z
    .boolean('Allow negative stock must be true or false.')
    .optional(),
});

export const ConfigureOrganizationRequestSchema = requestObject(
  'Request body is invalid or contains unsupported fields.',
)({
  name: z
    .string('Name must be text.')
    .min(2, 'Name must be at least 2 characters.')
    .max(120, 'Name must be 120 characters or fewer.')
    .optional(),
  timezone: z
    .string('Timezone must be text.')
    .max(64, 'Timezone must be 64 characters or fewer.')
    .optional(),
  defaultCurrency: z
    .string('Currency must be text.')
    .regex(
      /^[A-Z]{3}$/,
      'Use a 3-letter currency code (for example USD or MAD).',
    )
    .optional(),
  allowNegativeStock: z
    .boolean('Allow negative stock must be true or false.')
    .optional(),
});

export const SwitchOrganizationRequestSchema = requestObject(
  'Request body is invalid or contains unsupported fields.',
)({ organizationId: UUIDSchema, deviceId: UUIDSchema.optional() });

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

export const CreateCategoryRequestSchema = requestObject(
  'Request body is invalid or contains unsupported fields.',
)({
  name: z
    .string('Category name is required.')
    .min(1, 'Category name is required.')
    .max(200, 'Category name must be 200 characters or fewer.'),
  description: z
    .string('Description must be text.')
    .max(2000, 'Description must be 2000 characters or fewer.')
    .optional(),
});

export const UpdateCategoryRequestSchema = requestObject(
  'Request body is invalid or contains unsupported fields.',
)({
  name: z
    .string('Category name must be text.')
    .min(1, 'Category name cannot be empty.')
    .max(200, 'Category name must be 200 characters or fewer.')
    .optional(),
  description: z
    .string('Description must be text.')
    .max(2000, 'Description must be 2000 characters or fewer.')
    .optional(),
});

export const CreateWarehouseRequestSchema = requestObject(
  'Request body is invalid or contains unsupported fields.',
)({
  code: z
    .string('Warehouse code is required.')
    .min(1, 'Warehouse code is required.')
    .max(100, 'Warehouse code must be 100 characters or fewer.'),
  name: z
    .string('Warehouse name is required.')
    .min(1, 'Warehouse name is required.')
    .max(200, 'Warehouse name must be 200 characters or fewer.'),
  description: z
    .string('Description must be text.')
    .max(2000, 'Description must be 2000 characters or fewer.')
    .optional(),
});

export const UpdateWarehouseRequestSchema = requestObject(
  'Request body is invalid or contains unsupported fields.',
)({
  code: z
    .string('Warehouse code must be text.')
    .min(1, 'Warehouse code cannot be empty.')
    .max(100, 'Warehouse code must be 100 characters or fewer.')
    .optional(),
  name: z
    .string('Warehouse name must be text.')
    .min(1, 'Warehouse name cannot be empty.')
    .max(200, 'Warehouse name must be 200 characters or fewer.')
    .optional(),
  description: z
    .string('Description must be text.')
    .max(2000, 'Description must be 2000 characters or fewer.')
    .optional(),
});

export const CreateProductRequestSchema = requestObject(
  'Request body is invalid or contains unsupported fields.',
)({
  categoryId: UUIDSchema.optional(),
  sku: z
    .string('SKU is required.')
    .min(1, 'SKU is required.')
    .max(100, 'SKU must be 100 characters or fewer.'),
  name: z
    .string('Product name is required.')
    .min(1, 'Product name is required.')
    .max(200, 'Product name must be 200 characters or fewer.'),
  description: z
    .string('Description must be text.')
    .max(2000, 'Description must be 2000 characters or fewer.')
    .optional(),
  unit: ProductUnitSchema,
  reorderLevel: z
    .number('Reorder level must be a number.')
    .min(0, 'Reorder level cannot be negative.')
    .optional(),
  unitCost: z
    .number('Unit cost must be a number.')
    .min(0, 'Unit cost cannot be negative.')
    .optional(),
  isActive: z.boolean('Active status must be true or false.').optional(),
});

export const UpdateProductRequestSchema = requestObject(
  'Request body is invalid or contains unsupported fields.',
)({
  categoryId: UUIDSchema.nullable().optional(),
  sku: z
    .string('SKU must be text.')
    .min(1, 'SKU cannot be empty.')
    .max(100, 'SKU must be 100 characters or fewer.')
    .optional(),
  name: z
    .string('Product name must be text.')
    .min(1, 'Product name cannot be empty.')
    .max(200, 'Product name must be 200 characters or fewer.')
    .optional(),
  description: z
    .string('Description must be text.')
    .max(2000, 'Description must be 2000 characters or fewer.')
    .nullable()
    .optional(),
  unit: ProductUnitSchema.optional(),
  reorderLevel: z
    .number('Reorder level must be a number.')
    .min(0, 'Reorder level cannot be negative.')
    .nullable()
    .optional(),
  unitCost: z
    .number('Unit cost must be a number.')
    .min(0, 'Unit cost cannot be negative.')
    .nullable()
    .optional(),
  isActive: z.boolean('Active status must be true or false.').optional(),
});

export const CreateBarcodeRequestSchema = requestObject(
  'Request body is invalid or contains unsupported fields.',
)({
  barcode: z
    .string('Barcode is required.')
    .min(1, 'Barcode is required.')
    .max(255, 'Barcode must be 255 characters or fewer.'),
});

export const SearchProductsQuerySchema = requestObject(
  'Query parameters are invalid or contain unsupported fields.',
)({
  query: z
    .string('Search query must be text.')
    .max(200, 'Search query must be 200 characters or fewer.')
    .optional(),
  categoryId: UUIDSchema.optional(),
  availability: CatalogAvailabilitySchema.optional(),
  page: z.coerce
    .number('Page must be a number.')
    .int('Page must be a whole number.')
    .min(1, 'Page must be at least 1.')
    .optional(),
  limit: z.coerce
    .number('Limit must be a number.')
    .int('Limit must be a whole number.')
    .min(1, 'Limit must be at least 1.')
    .max(100, 'Limit must be at most 100.')
    .optional(),
});

export const ImportProductsRequestSchema = requestObject(
  'Request body is invalid or contains unsupported fields.',
)({
  csv: z
    .string('CSV content is required.')
    .min(1, 'CSV content is required.')
    .max(1_000_000, 'CSV content must be 1,000,000 characters or fewer.'),
});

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

export const RecordStockReceiptRequestSchema = requestObject(
  'Request body is invalid or contains unsupported fields.',
)({
  productId: UUIDSchema,
  warehouseId: UUIDSchema,
  quantity: z
    .number('Quantity must be a number.')
    .min(0.001, 'Quantity must be at least 0.001.'),
  idempotencyKey: z
    .string('Idempotency key is required.')
    .min(1, 'Idempotency key is required.')
    .max(255, 'Idempotency key must be 255 characters or fewer.'),
  reference: z
    .string('Reference must be text.')
    .max(255, 'Reference must be 255 characters or fewer.')
    .optional(),
  notes: z
    .string('Notes must be text.')
    .max(2000, 'Notes must be 2000 characters or fewer.')
    .optional(),
  occurredAt: DateTimeSchema.optional(),
});

export const RecordStockIssueRequestSchema = RecordStockReceiptRequestSchema;

export const TransferStockRequestSchema = requestObject(
  'Request body is invalid or contains unsupported fields.',
)({
  productId: UUIDSchema,
  sourceWarehouseId: UUIDSchema,
  destinationWarehouseId: UUIDSchema,
  quantity: z
    .number('Quantity must be a number.')
    .min(0.001, 'Quantity must be at least 0.001.'),
  idempotencyKey: z
    .string('Idempotency key is required.')
    .min(1, 'Idempotency key is required.')
    .max(255, 'Idempotency key must be 255 characters or fewer.'),
  reference: z
    .string('Reference must be text.')
    .max(255, 'Reference must be 255 characters or fewer.')
    .optional(),
  notes: z
    .string('Notes must be text.')
    .max(2000, 'Notes must be 2000 characters or fewer.')
    .optional(),
  occurredAt: DateTimeSchema.optional(),
});

export const AdjustStockRequestSchema = requestObject(
  'Request body is invalid or contains unsupported fields.',
)({
  productId: UUIDSchema,
  warehouseId: UUIDSchema,
  quantity: z.number('Quantity must be a number.'),
  reasonCode: AdjustmentReasonSchema,
  idempotencyKey: z
    .string('Idempotency key is required.')
    .min(1, 'Idempotency key is required.')
    .max(255, 'Idempotency key must be 255 characters or fewer.'),
  reference: z
    .string('Reference must be text.')
    .max(255, 'Reference must be 255 characters or fewer.')
    .optional(),
  notes: z
    .string('Notes must be text.')
    .max(2000, 'Notes must be 2000 characters or fewer.')
    .optional(),
  occurredAt: DateTimeSchema.optional(),
});

export const ReverseStockMovementRequestSchema = requestObject(
  'Request body is invalid or contains unsupported fields.',
)({
  idempotencyKey: z
    .string('Idempotency key is required.')
    .min(1, 'Idempotency key is required.')
    .max(255, 'Idempotency key must be 255 characters or fewer.'),
  reason: z
    .string('Reason is required.')
    .min(1, 'Reason is required.')
    .max(2000, 'Reason must be 2000 characters or fewer.'),
});

export const ViewStockBalancesQuerySchema = requestObject(
  'Query parameters are invalid or contain unsupported fields.',
)({
  productId: UUIDSchema.optional(),
  warehouseId: UUIDSchema.optional(),
  page: z.coerce
    .number('Page must be a number.')
    .int('Page must be a whole number.')
    .min(1, 'Page must be at least 1.')
    .optional(),
  limit: z.coerce
    .number('Limit must be a number.')
    .int('Limit must be a whole number.')
    .min(1, 'Limit must be at least 1.')
    .max(100, 'Limit must be at most 100.')
    .optional(),
});

export const ViewMovementHistoryQuerySchema = requestObject(
  'Query parameters are invalid or contain unsupported fields.',
)({
  from: DateTimeSchema.optional(),
  to: DateTimeSchema.optional(),
  type: StockMovementTypeSchema.optional(),
  productId: UUIDSchema.optional(),
  warehouseId: UUIDSchema.optional(),
  page: z.coerce
    .number('Page must be a number.')
    .int('Page must be a whole number.')
    .min(1, 'Page must be at least 1.')
    .optional(),
  limit: z.coerce
    .number('Limit must be a number.')
    .int('Limit must be a whole number.')
    .min(1, 'Limit must be at least 1.')
    .max(100, 'Limit must be at most 100.')
    .optional(),
});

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

export const StartInventoryCountRequestSchema = requestObject(
  'Request body is invalid or contains unsupported fields.',
)({
  warehouseId: UUIDSchema,
  name: z
    .string('Count name is required.')
    .min(1, 'Count name is required.')
    .max(200, 'Count name must be 200 characters or fewer.'),
});

export const RecordPhysicalQuantitiesRequestSchema = requestObject(
  'Request body is invalid or contains unsupported fields.',
)({
  itemId: UUIDSchema,
  countedQuantity: z
    .number('Counted quantity must be a number.')
    .min(0, 'Counted quantity cannot be negative.'),
  notes: z
    .string('Notes must be text.')
    .max(2000, 'Notes must be 2000 characters or fewer.')
    .optional(),
});

export const CancelInventoryCountRequestSchema = requestObject(
  'Request body is invalid or contains unsupported fields.',
)({
  reason: z
    .string('Reason must be text.')
    .max(2000, 'Reason must be 2000 characters or fewer.')
    .optional(),
});

export const ViewPreviousCountsQuerySchema = requestObject(
  'Query parameters are invalid or contain unsupported fields.',
)({
  warehouseId: UUIDSchema.optional(),
  page: z.coerce
    .number('Page must be a number.')
    .int('Page must be a whole number.')
    .min(1, 'Page must be at least 1.')
    .optional(),
  limit: z.coerce
    .number('Limit must be a number.')
    .int('Limit must be a whole number.')
    .min(1, 'Limit must be at least 1.')
    .max(100, 'Limit must be at most 100.')
    .optional(),
});

export const SyncOperationRequestSchema = requestObject(
  'Each operation must be a valid object without extra fields.',
)({
  operationId: UUIDSchema,
  operationType: SyncOperationTypeSchema,
  entityType: SyncEntityTypeSchema,
  entityId: UUIDSchema.optional(),
  payload: JsonRecordSchema,
  baseVersion: z
    .number('Base version must be a number.')
    .int('Base version must be a whole number.')
    .min(0, 'Base version cannot be negative.')
    .optional(),
  clientCreatedAt: DateTimeSchema.optional(),
});

export const RecordOfflineOperationsRequestSchema = requestObject(
  'Request body is invalid or contains unsupported fields.',
)({
  deviceId: UUIDSchema,
  deviceName: z
    .string('Device name is required.')
    .min(1, 'Device name is required.')
    .max(200, 'Device name must be 200 characters or fewer.'),
  platform: z
    .string('Platform must be text.')
    .max(100, 'Platform must be 100 characters or fewer.')
    .optional(),
  operations: z
    .array(SyncOperationRequestSchema, 'Operations must be a list.')
    .min(1, 'Provide at least one operation.'),
});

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

export const SynchronizePendingOperationsRequestSchema = requestObject(
  'Request body is invalid or contains unsupported fields.',
)({ deviceId: UUIDSchema });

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

export const ResolveSynchronizationConflictRequestSchema = requestObject(
  'Request body is invalid or contains unsupported fields.',
)({
  resolution: z.enum(['REJECTED', 'RETRY'], 'Choose REJECTED or RETRY.'),
});

export const RetryFailedOperationsRequestSchema = requestObject(
  'Request body is invalid or contains unsupported fields.',
)({ deviceId: UUIDSchema });

export const PullChangesQuerySchema = requestObject(
  'Query parameters are invalid or contain unsupported fields.',
)({
  after: z.coerce
    .number('After sequence must be a number.')
    .int('After sequence must be a whole number.')
    .min(0, 'After sequence cannot be negative.')
    .optional(),
  limit: z.coerce
    .number('Limit must be a number.')
    .int('Limit must be a whole number.')
    .min(1, 'Limit must be at least 1.')
    .max(100, 'Limit must be at most 100.')
    .optional(),
});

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

export const ViewDashboardQuerySchema = requestObject(
  'Query parameters are invalid or contain unsupported fields.',
)({
  warehouseId: UUIDSchema.optional(),
  from: DateTimeSchema.optional(),
  to: DateTimeSchema.optional(),
});

export const ViewInventoryReportsQuerySchema = requestObject(
  'Query parameters are invalid or contain unsupported fields.',
)({
  warehouseId: UUIDSchema.optional(),
  from: DateTimeSchema.optional(),
  to: DateTimeSchema.optional(),
  page: z.coerce
    .number('Page must be a number.')
    .int('Page must be a whole number.')
    .min(1, 'Page must be at least 1.')
    .optional(),
  limit: z.coerce
    .number('Limit must be a number.')
    .int('Limit must be a whole number.')
    .min(1, 'Limit must be at least 1.')
    .max(100, 'Limit must be at most 100.')
    .optional(),
});

export const ViewAuditHistoryQuerySchema = requestObject(
  'Query parameters are invalid or contain unsupported fields.',
)({
  memberId: UUIDSchema.optional(),
  action: z
    .string('Action must be text.')
    .max(100, 'Action must be 100 characters or fewer.')
    .optional(),
  entityType: z
    .string('Entity type must be text.')
    .max(100, 'Entity type must be 100 characters or fewer.')
    .optional(),
  from: DateTimeSchema.optional(),
  to: DateTimeSchema.optional(),
  page: z.coerce
    .number('Page must be a number.')
    .int('Page must be a whole number.')
    .min(1, 'Page must be at least 1.')
    .optional(),
  limit: z.coerce
    .number('Limit must be a number.')
    .int('Limit must be a whole number.')
    .min(1, 'Limit must be at least 1.')
    .max(100, 'Limit must be at most 100.')
    .optional(),
});
