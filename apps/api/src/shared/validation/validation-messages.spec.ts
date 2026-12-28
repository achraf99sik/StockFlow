import { BadRequestException } from '@nestjs/common';
import type { ZodSchema } from '@stockflow/contracts';
import {
  CreateOrganizationRequestSchema,
  LoginRequestSchema,
  RecordOfflineOperationsRequestSchema,
  RecordStockReceiptRequestSchema,
  RegisterRequestSchema,
  UpdateCategoryRequestSchema,
  UpdateProductRequestSchema,
  ViewStockBalancesQuerySchema,
} from '@stockflow/contracts';
import { ContractValidationPipe } from './contract-validation.pipe.js';

function messagesFor<T extends ZodSchema>(schema: T, value: unknown): string[] {
  try {
    new ContractValidationPipe(schema).transform(value);
  } catch (error) {
    if (error instanceof BadRequestException) {
      const response = error.getResponse() as { message: string[] };
      return response.message;
    }
    throw error;
  }
  throw new Error('Expected validation to fail.');
}

describe('contract validation', () => {
  it('reports friendly request body messages', () => {
    const messages = messagesFor(RegisterRequestSchema, {
      email: 'invalid',
      password: 'short',
      firstName: '',
      lastName: '',
    });
    expect(messages).toEqual(
      expect.arrayContaining([
        'Enter a valid email address.',
        'Password must be at least 8 characters.',
        'First name is required.',
        'Last name is required.',
      ]),
    );
  });

  it('reports a friendly message for unsupported fields', () => {
    expect(
      messagesFor(RegisterRequestSchema, {
        email: 'user@example.com',
        password: 'password123',
        firstName: 'Ada',
        lastName: 'Lovelace',
        unexpected: true,
      }),
    ).toContain('Request body is invalid or contains unsupported fields.');
  });

  it('rejects date-time values without a timezone like the contract', () => {
    expect(
      messagesFor(RecordStockReceiptRequestSchema, {
        productId: '123e4567-e89b-42d3-a456-426614174000',
        warehouseId: '123e4567-e89b-42d3-a456-426614174001',
        quantity: 1,
        idempotencyKey: 'receipt-1',
        occurredAt: '2026-01-01T10:00:00',
      }),
    ).toContain('Enter a valid date and time.');
  });

  it('reports a friendly nested operation message', () => {
    expect(
      messagesFor(RecordOfflineOperationsRequestSchema, {
        deviceId: '123e4567-e89b-42d3-a456-426614174000',
        deviceName: 'Scanner',
        operations: [1],
      }),
    ).toContain('Each operation must be a valid object without extra fields.');
  });

  it('rejects null for fields that are only optional in the contract', () => {
    expect(
      messagesFor(UpdateCategoryRequestSchema, { description: null }),
    ).not.toHaveLength(0);
    expect(
      messagesFor(LoginRequestSchema, {
        email: 'user@example.com',
        password: 'password123',
        organizationId: null,
      }),
    ).not.toHaveLength(0);
  });

  it('allows null for contract fields that are explicitly nullable', () => {
    expect(
      new ContractValidationPipe(UpdateProductRequestSchema).transform({
        categoryId: null,
        description: null,
        reorderLevel: null,
        unitCost: null,
      }),
    ).toEqual({
      categoryId: null,
      description: null,
      reorderLevel: null,
      unitCost: null,
    });
  });

  it('transforms query values and trims text like the contract', () => {
    expect(
      new ContractValidationPipe(ViewStockBalancesQuerySchema).transform({
        page: '2',
        limit: '10',
      }),
    ).toEqual({ page: 2, limit: 10 });

    expect(
      new ContractValidationPipe(CreateOrganizationRequestSchema).transform({
        name: '  Acme  ',
        slug: '  acme-org  ',
      }),
    ).toMatchObject({ name: 'Acme', slug: 'acme-org' });
  });
});
