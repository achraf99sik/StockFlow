import { BadRequestException } from '@nestjs/common';
import type { ZodSchema } from '@stockflow/contracts';
import {
  ConfigureOrganizationRequestSchema,
  CreateProductRequestSchema,
  ExportInventoryReportQuerySchema,
  ExportMovementHistoryQuerySchema,
  ImportProductsRequestSchema,
  RecordOfflineOperationsRequestSchema,
  RegisterRequestSchema,
  SetRolePermissionsRequestSchema,
  UpdateCategoryRequestSchema,
  UpdateProductRequestSchema,
  UpdateWarehouseRequestSchema,
  ViewAuditHistoryQuerySchema,
  ViewDashboardQuerySchema,
  ViewInventoryReportsQuerySchema,
  ViewMovementHistoryQuerySchema,
  ViewStockBalancesQuerySchema,
} from '@stockflow/contracts';
import { ContractValidationPipe } from './contract-validation.pipe.js';

interface ValidationResponse {
  message: string[];
  details: {
    issues: Array<{
      path: Array<string | number>;
      code: string;
      message: string;
    }>;
  };
}

function invalidResponse<T extends ZodSchema>(
  schema: T,
  value: unknown,
): ValidationResponse {
  try {
    new ContractValidationPipe(schema).transform(value);
  } catch (error) {
    if (error instanceof BadRequestException) {
      return error.getResponse() as ValidationResponse;
    }
    throw error;
  }
  throw new Error('Expected validation to fail.');
}

describe('contract validation edge cases', () => {
  it('keeps friendly messages while adding structured issue details', () => {
    const response = invalidResponse(RegisterRequestSchema, {
      email: 'invalid',
      password: 'short',
      firstName: '',
      lastName: '',
    });

    expect(response.message).toEqual(
      expect.arrayContaining([
        'Enter a valid email address.',
        'Password must be at least 8 characters.',
        'First name is required.',
        'Last name is required.',
      ]),
    );
    expect(response.message.every((message) => typeof message === 'string')).toBe(
      true,
    );
    expect(response.details.issues).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          path: ['email'],
          message: 'Enter a valid email address.',
          code: expect.any(String),
        }),
        expect.objectContaining({
          path: ['password'],
          message: 'Password must be at least 8 characters.',
          code: expect.any(String),
        }),
      ]),
    );
  });

  it('rejects inverted date ranges on every date-filtered query', () => {
    const range = {
      from: '2026-02-01T00:00:00.000Z',
      to: '2026-01-01T00:00:00.000Z',
    };

    for (const schema of [
      ViewMovementHistoryQuerySchema,
      ExportMovementHistoryQuerySchema,
      ViewDashboardQuerySchema,
      ViewInventoryReportsQuerySchema,
      ExportInventoryReportQuerySchema,
      ViewAuditHistoryQuerySchema,
    ]) {
      const response = invalidResponse(schema, range);
      expect(response.message).toContain(
        'End date must be on or after start date.',
      );
      expect(response.details.issues).toEqual(
        expect.arrayContaining([
          expect.objectContaining({
            path: ['to'],
            message: 'End date must be on or after start date.',
            code: expect.any(String),
          }),
        ]),
      );
    }
  });

  it('accepts equal date range boundaries', () => {
    const value = '2026-01-01T00:00:00.000Z';
    expect(
      new ContractValidationPipe(ViewMovementHistoryQuerySchema).transform({
        from: value,
        to: value,
      }),
    ).toEqual({ from: value, to: value });
  });

  it('uses dedicated export query schemas without pagination', () => {
    expect(
      new ContractValidationPipe(ExportMovementHistoryQuerySchema).transform({
        type: 'ISSUE',
      }),
    ).toEqual({ type: 'ISSUE' });

    expect(
      invalidResponse(ExportMovementHistoryQuerySchema, {
        page: '1',
        limit: '20',
      }).message,
    ).toContain('Query parameters are invalid or contain unsupported fields.');

    expect(
      new ContractValidationPipe(ExportInventoryReportQuerySchema).transform({
        warehouseId: '123e4567-e89b-42d3-a456-426614174000',
      }),
    ).toEqual({ warehouseId: '123e4567-e89b-42d3-a456-426614174000' });
    expect(
      invalidResponse(ExportInventoryReportQuerySchema, { limit: '20' }).message,
    ).toContain('Query parameters are invalid or contain unsupported fields.');
  });

  it('requires at least one field in partial update bodies', () => {
    for (const schema of [
      ConfigureOrganizationRequestSchema,
      UpdateCategoryRequestSchema,
      UpdateWarehouseRequestSchema,
      UpdateProductRequestSchema,
    ]) {
      const response = invalidResponse(schema, {});
      expect(response.message).toContain('Provide at least one field to update.');
      expect(response.details.issues).toEqual(
        expect.arrayContaining([
          expect.objectContaining({
            message: 'Provide at least one field to update.',
          }),
        ]),
      );
    }
  });

  it('validates organization timezone and currency codes', () => {
    expect(
      invalidResponse(ConfigureOrganizationRequestSchema, {
        timezone: 'Mars/Olympus_Mons',
      }).message,
    ).toContain('Enter a valid timezone (for example Africa/Casablanca).');

    const currency = invalidResponse(ConfigureOrganizationRequestSchema, {
      defaultCurrency: 'US',
    });
    expect(currency.message).toContain(
      'Use a 3-letter currency code (for example USD or MAD).',
    );

    expect(
      invalidResponse(ConfigureOrganizationRequestSchema, {
        defaultCurrency: '12A',
      }).message,
    ).toContain('Use a 3-letter currency code (for example USD or MAD).');
  });

  it('validates permission key arrays', () => {
    expect(
      invalidResponse(SetRolePermissionsRequestSchema, { permissionKeys: [] })
        .message,
    ).toEqual(
      expect.arrayContaining(['Select at least one permission.']),
    );
    expect(
      invalidResponse(SetRolePermissionsRequestSchema, {
        permissionKeys: [' '],
      }).message,
    ).toContain('Permission keys cannot be empty.');
    expect(
      invalidResponse(SetRolePermissionsRequestSchema, {
        permissionKeys: Array.from({ length: 101 }, (_, index) => `perm.${index}`),
      }).message,
    ).toContain('Select at most 100 permissions.');
    expect(
      invalidResponse(SetRolePermissionsRequestSchema, {
        permissionKeys: ['catalog.read', 'catalog.read'],
      }).message,
    ).toContain('Permission keys must be unique.');
  });

  it('limits offline operation batches', () => {
    const operation = {
      operationId: '123e4567-e89b-42d3-a456-426614174000',
      operationType: 'CREATE',
      entityType: 'STOCK_MOVEMENT',
      payload: {},
    };
    const response = invalidResponse(RecordOfflineOperationsRequestSchema, {
      deviceId: '123e4567-e89b-42d3-a456-426614174000',
      deviceName: 'Scanner',
      operations: Array.from({ length: 501 }, () => operation),
    });
    expect(response.message).toContain('Provide at most 500 operations.');
  });

  it('rejects NUL characters in imported CSV content', () => {
    const response = invalidResponse(ImportProductsRequestSchema, {
      csv: 'name,sku\nWidget,SKU-1\u0000',
    });
    expect(response.message).toContain(
      'CSV content contains unsupported characters.',
    );
  });

  it('enforces decimal scale and non-negative quantities in contracts', () => {
    expect(
      invalidResponse(CreateProductRequestSchema, {
        sku: 'SKU-1',
        name: 'Widget',
        unit: 'PIECE',
        unitCost: 1.2345,
      }).message,
    ).toContain('Unit cost can have at most 3 decimal places.');

    expect(
      invalidResponse(CreateProductRequestSchema, {
        sku: 'SKU-1',
        name: 'Widget',
        unit: 'PIECE',
        unitCost: -1,
      }).message,
    ).toContain('Unit cost cannot be negative.');
  });

  it('enforces query pagination limits', () => {
    expect(
      invalidResponse(ViewStockBalancesQuerySchema, { limit: '101' }).message,
    ).toContain('Limit must be at most 100.');
    expect(
      invalidResponse(ViewStockBalancesQuerySchema, { page: '0' }).message,
    ).toContain('Page must be at least 1.');
  });
});
