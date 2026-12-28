import 'reflect-metadata';
import { validate } from 'class-validator';
import { RecordOfflineOperationsDto } from '@sync/presentation/dtos/record-offline-operations.dto.js';
import { RecordStockReceiptDto } from '@inventory/presentation/dtos/record-stock-receipt.dto.js';
import { RegisterRequestSchema } from '@stockflow/contracts';

describe('validation messages', () => {
  it('uses friendly DTO messages instead of class-validator defaults', async () => {
    const errors = await validate(new RecordStockReceiptDto(), {
      whitelist: true,
      forbidNonWhitelisted: true,
    });
    const messages = errors.flatMap((error) =>
      Object.values(error.constraints ?? {}),
    );

    expect(messages).toContain('Product must be a valid identifier.');
    expect(messages).toContain('Quantity must be a number.');
    expect(messages).not.toEqual(
      expect.arrayContaining([expect.stringMatching(/must be a UUID/i)]),
    );
  });

  it('rejects date-time values without a timezone like the contract', async () => {
    const errors = await validate(
      Object.assign(new RecordStockReceiptDto(), {
        productId: '123e4567-e89b-42d3-a456-426614174000',
        warehouseId: '123e4567-e89b-42d3-a456-426614174001',
        quantity: 1,
        idempotencyKey: 'receipt-1',
        occurredAt: '2026-01-01T10:00:00',
      }),
    );
    expect(errors).toHaveLength(1);
    expect(errors[0].constraints).toEqual({
      isContractDateTime: 'Occurred at must be a valid date and time.',
    });
  });

  it('reports friendly nested validation errors', async () => {
    const errors = await validate(
      Object.assign(new RecordOfflineOperationsDto(), {
        deviceId: '123e4567-e89b-42d3-a456-426614174000',
        deviceName: 'Scanner',
        operations: [1],
      }),
    );
    expect(errors).toHaveLength(1);
    expect(errors[0].children).toHaveLength(1);
  });

  it('uses friendly request contract messages for malformed payloads', () => {
    const result = RegisterRequestSchema.safeParse({
      email: 'invalid',
      password: 'short',
      firstName: '',
      lastName: '',
      unexpected: true,
    });
    expect(result.success).toBe(false);
    if (result.success) return;
    expect(result.error.issues.map((issue) => issue.message)).toEqual(
      expect.arrayContaining([
        'Enter a valid email address.',
        'Password must be at least 8 characters.',
        'First name is required.',
        'Last name is required.',
        'Request body is invalid or contains unsupported fields.',
      ]),
    );
  });
});
