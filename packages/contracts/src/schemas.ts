import { z } from 'zod';

const REQUEST_BODY_INVALID =
  'Request body is invalid or contains unsupported fields.';
const QUERY_PARAMS_INVALID =
  'Query parameters are invalid or contain unsupported fields.';

const strictObjectWithMessage =
  (message: string) =>
  <T extends z.ZodRawShape>(shape: T) =>
    z.strictObject(shape, message);

const requestBody = strictObjectWithMessage(REQUEST_BODY_INVALID);
const queryParams = strictObjectWithMessage(QUERY_PARAMS_INVALID);

const maxLengthMessage = (label: string, max: number) =>
  `${label} must be ${max.toLocaleString('en-US')} characters or fewer.`;

interface TextOptions {
  min?: number;
  minMessage?: string;
  trim?: boolean;
  toLowerCase?: boolean;
  toUpperCase?: boolean;
}

function applyTextTransforms(
  schema: z.ZodString,
  options: Pick<TextOptions, 'trim' | 'toLowerCase' | 'toUpperCase'>,
): z.ZodString {
  let next = schema;
  if (options.trim) next = next.trim();
  if (options.toLowerCase) next = next.toLowerCase();
  if (options.toUpperCase) next = next.toUpperCase();
  return next;
}

function requiredText(label: string, max?: number, options: TextOptions = {}) {
  let schema = applyTextTransforms(z.string(`${label} is required.`), {
    trim: options.trim ?? true,
    toLowerCase: options.toLowerCase,
    toUpperCase: options.toUpperCase,
  });
  schema = schema.min(
    options.min ?? 1,
    options.minMessage ?? `${label} is required.`,
  );
  if (max !== undefined) {
    schema = schema.max(max, maxLengthMessage(label, max));
  }
  return schema;
}

function optionalText(label: string, max: number, options: TextOptions = {}) {
  let schema = applyTextTransforms(z.string(`${label} must be text.`), {
    trim: options.trim ?? true,
    toLowerCase: options.toLowerCase,
    toUpperCase: options.toUpperCase,
  });
  if (options.min !== undefined) {
    schema = schema.min(
      options.min,
      options.minMessage ?? `${label} cannot be empty.`,
    );
  }
  schema = schema.max(max, maxLengthMessage(label, max));
  return schema.optional();
}

function nullableOptionalText(
  label: string,
  max: number,
  options: TextOptions = {},
) {
  return optionalText(label, max, options).nullable().optional();
}

interface NumberOptions {
  min?: number;
  minMessage?: string;
  nonZero?: boolean;
  scale?: number;
  scaleMessage?: string;
}

function hasAtMostDecimals(value: number, scale: number): boolean {
  const factor = 10 ** scale;
  return Math.abs(value * factor - Math.round(value * factor)) < 1e-9;
}

function finiteNumberSchema(label: string, options: NumberOptions = {}) {
  let schema = z
    .number(`${label} must be a number.`)
    .refine((value) => Number.isFinite(value), `${label} must be a finite number.`);

  if (options.nonZero) {
    schema = schema.refine(
      (value) => value !== 0,
      `${label} cannot be zero.`,
    );
  }

  if (options.min !== undefined) {
    schema = schema.min(
      options.min,
      options.minMessage ??
        `${label} must be at least ${options.min.toLocaleString('en-US')}.`,
    );
  }

  if (options.scale !== undefined) {
    const scale = options.scale;
    schema = schema.refine(
      (value) => hasAtMostDecimals(value, scale),
      options.scaleMessage ??
        `${label} can have at most ${scale} decimal places.`,
    );
  }
  return schema;
}

function optionalNumber(label: string, options: NumberOptions = {}) {
  return finiteNumberSchema(label, options).optional();
}

function nullableOptionalNumber(label: string, options: NumberOptions = {}) {
  return finiteNumberSchema(label, options).nullable().optional();
}

function applyMin<
  TSchema extends { min: (min: number, message?: string) => TSchema },
>(
  schema: TSchema,
  label: string,
  options: Pick<NumberOptions, 'min' | 'minMessage'>,
): TSchema {
  if (options.min === undefined) return schema;
  return schema.min(
    options.min,
    options.minMessage ??
      `${label} must be at least ${options.min.toLocaleString('en-US')}.`,
  );
}

function optionalInt(
  label: string,
  options: Pick<NumberOptions, 'min' | 'minMessage'> = {},
) {
  const schema = applyMin(
    z
      .number(`${label} must be a number.`)
      .refine((value) => Number.isFinite(value), `${label} must be a finite number.`)
      .int(`${label} must be a whole number.`),
    label,
    options,
  );
  return schema.optional();
}

function optionalQueryInt(
  label: string,
  options: Pick<NumberOptions, 'min' | 'minMessage'> & {
    max?: number;
    maxMessage?: string;
  } = {},
) {
  let schema = applyMin(
    z.coerce
      .number(`${label} must be a number.`)
      .refine((value) => Number.isFinite(value), `${label} must be a finite number.`)
      .int(`${label} must be a whole number.`),
    label,
    options,
  );
  if (options.max !== undefined) {
    schema = schema.max(
      options.max,
      options.maxMessage ??
        `${label} must be at most ${options.max.toLocaleString('en-US')}.`,
    );
  }
  return schema.optional();
}

const optionalBoolean = (label: string) =>
  z.boolean(`${label} must be true or false.`).optional();

const DATE_RANGE_MESSAGE = 'End date must be on or after start date.';

const hasValidDateRange = (data: { from?: string; to?: string }): boolean =>
  !data.from ||
  !data.to ||
  new Date(data.from).getTime() <= new Date(data.to).getTime();

const withDateRange = <T extends z.ZodObject<z.ZodRawShape>>(schema: T) =>
  schema.refine(hasValidDateRange, {
    message: DATE_RANGE_MESSAGE,
    path: ['to'],
  });

const atLeastOneFieldMessage = 'Provide at least one field to update.';

function hasAtLeastOneDefinedField(data: Record<string, unknown>): boolean {
  return Object.values(data).some((value) => value !== undefined);
}

const withAtLeastOneField = <T extends z.ZodObject<z.ZodRawShape>>(schema: T) =>
  schema.refine(hasAtLeastOneDefinedField, {
    message: atLeastOneFieldMessage,
  });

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

export const ApiErrorSchema = z.strictObject({
  statusCode: z.number().int(),
  error: z.string(),
  code: z.string(),
  message: z.union([z.string(), z.array(z.string())]),
  details: JsonRecordSchema.optional(),
  requestId: z.string().optional(),
  timestamp: z.string(),
  path: z.string(),
});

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

export const AuthUserSchema = z.strictObject({
  id: UUIDSchema,
  email: z.email(),
  firstName: z.string(),
  lastName: z.string(),
  emailVerified: z.boolean(),
  createdAt: DateTimeSchema,
});

export const OrganizationMembershipSchema = z.strictObject({
  organizationId: UUIDSchema,
  memberId: UUIDSchema,
  roles: z.array(z.string()),
  permissions: z.array(z.string()),
});

export const MemberStatusSchema = z.enum(
  ['INVITED', 'ACTIVE', 'SUSPENDED'],
  'Unknown member status.',
);

export const OrganizationMemberSummarySchema = z.strictObject({
  id: UUIDSchema,
  email: z.email(),
  firstName: z.string(),
  lastName: z.string(),
  status: MemberStatusSchema,
  roles: z.array(z.string()),
});

export const OrganizationRoleSummarySchema = z.strictObject({
  id: UUIDSchema,
  key: z.string(),
  name: z.string(),
  description: z.string().nullable(),
  permissions: z.array(z.string()),
});

const emailSchema = z
  .string('Email is required.')
  .trim()
  .toLowerCase()
  .email('Enter a valid email address.')
  .max(255, maxLengthMessage('Email', 255));
const passwordSchema = z
  .string('Password is required.')
  .min(8, 'Password must be at least 8 characters.')
  .max(128, maxLengthMessage('Password', 128));
const refreshTokenSchema = requiredText('Refresh token');

const optionalUuid = UUIDSchema.optional();
const optionalDateTime = DateTimeSchema.optional();
const optionalDescription = optionalText('Description', 2000);
const nullableOptionalDescription = nullableOptionalText('Description', 2000);
const optionalPage = optionalQueryInt('Page', { min: 1 });
const optionalLimit = optionalQueryInt('Limit', { min: 1, max: 100 });
const optionalPagination = { page: optionalPage, limit: optionalLimit };

export const RegisterRequestSchema = requestBody({
  email: emailSchema,
  password: passwordSchema,
  firstName: requiredText('First name', 80),
  lastName: requiredText('Last name', 80),
});

export const LoginRequestSchema = requestBody({
  email: emailSchema,
  password: passwordSchema,
  organizationId: optionalUuid,
  deviceId: optionalUuid,
});

export const LoginResponseSchema = z.strictObject({
  accessToken: z.string(),
  refreshToken: z.string().optional(),
  accessExpiresIn: z.number().int().positive(),
  user: AuthUserSchema,
  memberships: z.array(OrganizationMembershipSchema),
  organizationId: UUIDSchema.optional(),
  memberId: UUIDSchema.optional(),
  roles: z.array(z.string()).optional(),
});

export const RefreshRequestSchema = requestBody({
  refreshToken: refreshTokenSchema,
});

export const RefreshResponseSchema = z.strictObject({
  accessToken: z.string(),
  refreshToken: z.string(),
  accessExpiresIn: z.number().int().positive(),
});

export const ActiveSessionSchema = z.strictObject({
  id: UUIDSchema,
  organizationId: UUIDSchema,
  organizationName: z.string(),
  deviceId: UUIDSchema.nullable(),
  deviceName: z.string().nullable(),
  expiresAt: DateTimeSchema,
  createdAt: DateTimeSchema,
  lastUsedAt: DateTimeSchema.nullable(),
});

export const AcceptInvitationRequestSchema = requestBody({
  token: requiredText('Invitation token'),
});

export const AcceptInvitationResponseSchema = z.strictObject({
  organizationId: UUIDSchema,
  organizationName: z.string(),
  memberId: UUIDSchema,
  memberName: z.string(),
});

export const AssignRoleRequestSchema = requestBody({ roleId: UUIDSchema });

export const SetRolePermissionsRequestSchema = requestBody({
  permissionKeys: z
    .array(
      z
        .string('Each permission key must be text.')
        .trim()
        .min(1, 'Permission keys cannot be empty.')
        .max(100, maxLengthMessage('Permission key', 100)),
      'Permissions must be a list.',
    )
    .min(1, 'Select at least one permission.')
    .max(100, 'Select at most 100 permissions.')
    .refine(
      (values) => new Set(values).size === values.length,
      'Permission keys must be unique.',
    ),
});

export const RequestPasswordResetRequestSchema = requestBody({
  email: emailSchema,
});

export const ResetPasswordRequestSchema = requestBody({
  token: requiredText('Reset token'),
  password: passwordSchema,
});

export const OrganizationSchema = z.strictObject({
  id: UUIDSchema,
  name: z.string(),
  slug: z.string(),
  timezone: z.string(),
  defaultCurrency: z.string().length(3),
  allowNegativeStock: z.boolean(),
  createdAt: DateTimeSchema,
  updatedAt: DateTimeSchema,
});

function isValidTimeZone(value: string): boolean {
  try {
    new Intl.DateTimeFormat('en-US', { timeZone: value }).format();
    return true;
  } catch {
    return false;
  }
}

const timezoneField = optionalText('Timezone', 64).refine(
  (value) => value === undefined || isValidTimeZone(value),
  'Enter a valid timezone (for example Africa/Casablanca).',
);
const defaultCurrencyField = optionalText('Currency', 3, {
  min: 3,
  minMessage: 'Use a 3-letter currency code (for example USD or MAD).',
  toUpperCase: true,
}).refine(
  (value) => value === undefined || /^[A-Z]{3}$/.test(value),
  'Use a 3-letter currency code (for example USD or MAD).',
);

export const CreateOrganizationRequestSchema = requestBody({
  name: requiredText('Name', 120, {
    min: 2,
    minMessage: 'Name must be at least 2 characters.',
  }),
  slug: requiredText('Slug', 64, {
    min: 2,
    minMessage: 'Slug must be at least 2 characters.',
    toLowerCase: true,
  }).regex(
    /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
    'Use lowercase letters, numbers, and single hyphens only (for example my-org).',
  ),
  timezone: timezoneField,
  defaultCurrency: defaultCurrencyField,
  allowNegativeStock: optionalBoolean('Allow negative stock'),
});

export const ConfigureOrganizationRequestSchema = withAtLeastOneField(
  requestBody({
    name: optionalText('Name', 120, {
      min: 2,
      minMessage: 'Name must be at least 2 characters.',
    }),
    timezone: timezoneField,
    defaultCurrency: defaultCurrencyField,
    allowNegativeStock: optionalBoolean('Allow negative stock'),
  }),
);

export const SwitchOrganizationRequestSchema = requestBody({
  organizationId: UUIDSchema,
  deviceId: optionalUuid,
});

export const SwitchOrganizationResponseSchema = z.strictObject({
  accessToken: z.string(),
  refreshToken: z.string(),
  accessExpiresIn: z.number().int().positive(),
  organization: OrganizationSchema,
});

export const CatalogCategorySchema = z.strictObject({
  id: UUIDSchema,
  name: z.string(),
  description: z.string().nullable(),
  createdAt: DateTimeSchema,
  updatedAt: DateTimeSchema,
  deletedAt: DateTimeSchema.nullable(),
});

export const CatalogBarcodeSchema = z.strictObject({
  id: UUIDSchema,
  productId: UUIDSchema,
  barcode: z.string(),
  createdAt: DateTimeSchema,
});

export const CatalogProductSchema = z.strictObject({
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
});

export const PageSchema = <T extends z.ZodType>(itemSchema: T) =>
  z.strictObject({
    items: z.array(itemSchema),
    total: z.number().int().nonnegative(),
    page: z.number().int().positive(),
    limit: z.number().int().positive(),
  });

export const CatalogProductPageSchema = PageSchema(CatalogProductSchema);

export const CatalogWarehouseSchema = z.strictObject({
  id: UUIDSchema,
  code: z.string(),
  name: z.string(),
  description: z.string().nullable(),
  isActive: z.boolean(),
  createdAt: DateTimeSchema,
  updatedAt: DateTimeSchema,
  deletedAt: DateTimeSchema.nullable(),
});

export const CatalogWarehouseStockSchema = z.strictObject({
  id: UUIDSchema,
  productId: UUIDSchema,
  warehouseId: UUIDSchema,
  productSku: z.string(),
  productName: z.string(),
  productUnit: ProductUnitSchema,
  quantity: z.string(),
  version: z.number().int(),
  updatedAt: DateTimeSchema,
});

export const CreateCategoryRequestSchema = requestBody({
  name: requiredText('Category name', 200),
  description: optionalDescription,
});

export const UpdateCategoryRequestSchema = withAtLeastOneField(
  requestBody({
    name: optionalText('Category name', 200, { min: 1 }),
    description: optionalDescription,
  }),
);

const optionalWarehouseCode = optionalText('Warehouse code', 100, {
  min: 1,
  toUpperCase: true,
});
const optionalWarehouseName = optionalText('Warehouse name', 200, { min: 1 });

export const CreateWarehouseRequestSchema = requestBody({
  code: requiredText('Warehouse code', 100, { toUpperCase: true }),
  name: requiredText('Warehouse name', 200),
  description: optionalDescription,
});

export const UpdateWarehouseRequestSchema = withAtLeastOneField(
  requestBody({
    code: optionalWarehouseCode,
    name: optionalWarehouseName,
    description: optionalDescription,
  }),
);

export const CreateProductRequestSchema = requestBody({
  categoryId: optionalUuid,
  sku: requiredText('SKU', 100),
  name: requiredText('Product name', 200),
  description: optionalDescription,
  unit: ProductUnitSchema,
  reorderLevel: optionalNumber('Reorder level', {
    min: 0,
    minMessage: 'Reorder level cannot be negative.',
    scale: 3,
    scaleMessage: 'Reorder level can have at most 3 decimal places.',
  }),
  unitCost: optionalNumber('Unit cost', {
    min: 0,
    minMessage: 'Unit cost cannot be negative.',
    scale: 3,
    scaleMessage: 'Unit cost can have at most 3 decimal places.',
  }),
  isActive: optionalBoolean('Active status'),
});

export const UpdateProductRequestSchema = withAtLeastOneField(
  requestBody({
    categoryId: UUIDSchema.nullable().optional(),
    sku: optionalText('SKU', 100, { min: 1 }),
    name: optionalText('Product name', 200, { min: 1 }),
    description: nullableOptionalDescription,
    unit: ProductUnitSchema.optional(),
    reorderLevel: nullableOptionalNumber('Reorder level', {
      min: 0,
      minMessage: 'Reorder level cannot be negative.',
      scale: 3,
      scaleMessage: 'Reorder level can have at most 3 decimal places.',
    }),
    unitCost: nullableOptionalNumber('Unit cost', {
      min: 0,
      minMessage: 'Unit cost cannot be negative.',
      scale: 3,
      scaleMessage: 'Unit cost can have at most 3 decimal places.',
    }),
    isActive: optionalBoolean('Active status'),
  }),
);

export const CreateBarcodeRequestSchema = requestBody({
  barcode: requiredText('Barcode', 255),
});

export const SearchProductsQuerySchema = queryParams({
  query: optionalText('Search query', 200),
  categoryId: optionalUuid,
  availability: CatalogAvailabilitySchema.optional(),
  ...optionalPagination,
});

export const ImportProductsRequestSchema = requestBody({
  csv: requiredText('CSV content', 1_000_000).refine(
    (value) => !value.includes('\u0000'),
    'CSV content contains unsupported characters.',
  ),
});

export const ImportProductsResponseSchema = z.strictObject({
  imported: z.number().int().nonnegative(),
});

export const InventoryLedgerEntrySchema = z.strictObject({
  id: UUIDSchema,
  productId: UUIDSchema,
  warehouseId: UUIDSchema,
  delta: z.string(),
  balanceAfter: z.string(),
  createdAt: DateTimeSchema,
});

export const InventoryMovementSchema = z.strictObject({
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
});

export const InventoryStockBalanceSchema = z.strictObject({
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
});

export const InventoryPageSchema = PageSchema(InventoryStockBalanceSchema);

const positiveQuantity = finiteNumberSchema('Quantity', {
  min: 0.001,
  minMessage: 'Quantity must be at least 0.001.',
  scale: 3,
  scaleMessage: 'Quantity can have at most 3 decimal places.',
});
const stockMovementMetadata = {
  idempotencyKey: requiredText('Idempotency key', 255),
  reference: optionalText('Reference', 255),
  notes: optionalText('Notes', 2000),
  occurredAt: optionalDateTime,
};

export const RecordStockReceiptRequestSchema = requestBody({
  productId: UUIDSchema,
  warehouseId: UUIDSchema,
  quantity: positiveQuantity,
  ...stockMovementMetadata,
});

export const RecordStockIssueRequestSchema = RecordStockReceiptRequestSchema;

export const TransferStockRequestSchema = requestBody({
  productId: UUIDSchema,
  sourceWarehouseId: UUIDSchema,
  destinationWarehouseId: UUIDSchema,
  quantity: positiveQuantity,
  ...stockMovementMetadata,
}).refine(
  (data) => data.sourceWarehouseId !== data.destinationWarehouseId,
  {
    message: 'Source and destination warehouses must be different.',
    path: ['destinationWarehouseId'],
  },
);

export const AdjustStockRequestSchema = requestBody({
  productId: UUIDSchema,
  warehouseId: UUIDSchema,
  quantity: finiteNumberSchema('Quantity', {
    nonZero: true,
    scale: 3,
    scaleMessage: 'Quantity can have at most 3 decimal places.',
  }),
  reasonCode: AdjustmentReasonSchema,
  ...stockMovementMetadata,
});

export const ReverseStockMovementRequestSchema = requestBody({
  idempotencyKey: requiredText('Idempotency key', 255),
  reason: requiredText('Reason', 2000),
});

export const ViewStockBalancesQuerySchema = queryParams({
  productId: optionalUuid,
  warehouseId: optionalUuid,
  ...optionalPagination,
});

export const ViewMovementHistoryQuerySchema = withDateRange(
  queryParams({
    from: optionalDateTime,
    to: optionalDateTime,
    type: StockMovementTypeSchema.optional(),
    productId: optionalUuid,
    warehouseId: optionalUuid,
    ...optionalPagination,
  }),
);

export const ExportMovementHistoryQuerySchema = withDateRange(
  queryParams({
    from: optionalDateTime,
    to: optionalDateTime,
    type: StockMovementTypeSchema.optional(),
    productId: optionalUuid,
    warehouseId: optionalUuid,
  }),
);

export const CountingAttemptSchema = z.strictObject({
  id: UUIDSchema,
  inventoryItemId: UUIDSchema,
  countedByMemberId: UUIDSchema,
  attemptNumber: z.number().int().positive(),
  countedQuantity: z.string(),
  notes: z.string().nullable(),
  isAccepted: z.boolean(),
  countedAt: DateTimeSchema,
});

export const CountingItemSchema = z.strictObject({
  id: UUIDSchema,
  productId: UUIDSchema,
  snapshotQuantity: z.string(),
  createdAt: DateTimeSchema,
  attempts: z.array(CountingAttemptSchema),
});

export const CountingSessionSchema = z.strictObject({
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
});

export const CountingDifferenceSchema = z.strictObject({
  itemId: UUIDSchema,
  productId: UUIDSchema,
  snapshotQuantity: z.string(),
  countedQuantity: z.string(),
  difference: z.string(),
});

export const StartInventoryCountRequestSchema = requestBody({
  warehouseId: UUIDSchema,
  name: requiredText('Count name', 200),
});

export const RecordPhysicalQuantitiesRequestSchema = requestBody({
  itemId: UUIDSchema,
  countedQuantity: finiteNumberSchema('Counted quantity', {
    min: 0,
    minMessage: 'Counted quantity cannot be negative.',
    scale: 3,
    scaleMessage: 'Counted quantity can have at most 3 decimal places.',
  }),
  notes: optionalText('Notes', 2000),
});

export const CancelInventoryCountRequestSchema = requestBody({
  reason: optionalText('Reason', 2000),
});

export const ViewPreviousCountsQuerySchema = queryParams({
  warehouseId: optionalUuid,
  ...optionalPagination,
});

const syncOperationObject = strictObjectWithMessage(
  'Each operation must be a valid object without extra fields.',
);

export const SyncOperationRequestSchema = syncOperationObject({
  operationId: UUIDSchema,
  operationType: SyncOperationTypeSchema,
  entityType: SyncEntityTypeSchema,
  entityId: optionalUuid,
  payload: JsonRecordSchema,
  baseVersion: optionalInt('Base version', {
    min: 0,
    minMessage: 'Base version cannot be negative.',
  }),
  clientCreatedAt: optionalDateTime,
});

export const RecordOfflineOperationsRequestSchema = requestBody({
  deviceId: UUIDSchema,
  deviceName: requiredText('Device name', 200),
  platform: optionalText('Platform', 100),
  operations: z
    .array(SyncOperationRequestSchema, 'Operations must be a list.')
    .min(1, 'Provide at least one operation.')
    .max(500, 'Provide at most 500 operations.'),
});

export const SyncOperationResponseSchema = z.strictObject({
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
});

const deviceIdBody = { deviceId: UUIDSchema };

export const SynchronizePendingOperationsRequestSchema =
  requestBody(deviceIdBody);

export const SynchronizePendingOperationsResponseSchema = z.strictObject({
  deviceId: UUIDSchema,
  results: z.array(
    z.strictObject({
      operationId: UUIDSchema,
      status: z.enum(['ACCEPTED', 'REJECTED', 'CONFLICT', 'RETRY']),
      message: z.string().optional(),
      serverEntityId: UUIDSchema.optional(),
    }),
  ),
});

export const SyncStatusResponseSchema = z.strictObject({
  deviceId: UUIDSchema,
  lastSyncAt: DateTimeSchema.nullable(),
  counts: z.record(SyncStatusSchema, z.number().int().nonnegative()),
  pending: z.number().int().nonnegative(),
  retry: z.number().int().nonnegative(),
  conflicted: z.number().int().nonnegative(),
  failed: z.number().int().nonnegative(),
  accepted: z.number().int().nonnegative(),
});

export const ResolveSynchronizationConflictRequestSchema = requestBody({
  resolution: z.enum(['REJECTED', 'RETRY'], 'Choose REJECTED or RETRY.'),
});

export const RetryFailedOperationsRequestSchema = requestBody({
  ...deviceIdBody,
});

export const InspectSynchronizationStatusQuerySchema = queryParams({
  ...deviceIdBody,
});

export const PullChangesQuerySchema = queryParams({
  after: optionalQueryInt('After sequence', {
    min: 0,
    minMessage: 'After sequence cannot be negative.',
  }),
  limit: optionalLimit,
});

export const SyncChangeSchema = z.strictObject({
  id: UUIDSchema,
  sequence: z.string(),
  entityType: SyncEntityTypeSchema,
  entityId: UUIDSchema,
  changeType: ChangeTypeSchema,
  payload: JsonRecordSchema.nullable(),
  createdAt: DateTimeSchema,
});

export const PullChangesResponseSchema = z.strictObject({
  changes: z.array(SyncChangeSchema),
  nextSequence: z.string(),
});

export const RetryFailedOperationsResponseSchema = z.strictObject({
  retried: z.number().int().nonnegative(),
});

export const CachedDataResponseSchema = z.strictObject({
  products: z.array(CatalogProductSchema),
  warehouses: z.array(CatalogWarehouseSchema),
  stockBalances: z.array(InventoryStockBalanceSchema),
});

export const DashboardSummarySchema = z.strictObject({
  totalProducts: z.number().int().nonnegative(),
  activeProducts: z.number().int().nonnegative(),
  totalWarehouses: z.number().int().nonnegative(),
  activeWarehouses: z.number().int().nonnegative(),
  totalStockQuantity: z.string(),
  inventoryValue: z.string(),
  lowStockCount: z.number().int().nonnegative(),
  recentMovements: z.array(
    z.strictObject({
      id: UUIDSchema,
      type: StockMovementTypeSchema,
      reference: z.string().nullable(),
      occurredAt: DateTimeSchema,
      createdByMemberId: UUIDSchema,
      createdByName: z.string(),
      entryCount: z.number().int().nonnegative(),
    }),
  ),
  stockDistribution: z.array(
    z.strictObject({
      warehouseId: UUIDSchema,
      warehouseCode: z.string(),
      warehouseName: z.string(),
      quantity: z.string(),
    }),
  ),
});

export const InventoryReportSchema = z.strictObject({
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
});

export const AuditLogSchema = z.strictObject({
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
});

export const ReportingPageSchema = PageSchema(InventoryReportSchema);
export const AuditLogPageSchema = PageSchema(AuditLogSchema);

export const ViewDashboardQuerySchema = withDateRange(
  queryParams({
    warehouseId: optionalUuid,
    from: optionalDateTime,
    to: optionalDateTime,
  }),
);

export const ViewInventoryReportsQuerySchema = withDateRange(
  queryParams({
    warehouseId: optionalUuid,
    from: optionalDateTime,
    to: optionalDateTime,
    ...optionalPagination,
  }),
);

export const ExportInventoryReportQuerySchema = withDateRange(
  queryParams({
    warehouseId: optionalUuid,
    from: optionalDateTime,
    to: optionalDateTime,
  }),
);

export const ViewAuditHistoryQuerySchema = withDateRange(
  queryParams({
    memberId: optionalUuid,
    memberName: optionalText('Member name', 120),
    action: optionalText('Action', 100),
    entityType: optionalText('Entity type', 100),
    from: optionalDateTime,
    to: optionalDateTime,
    ...optionalPagination,
  }),
);
