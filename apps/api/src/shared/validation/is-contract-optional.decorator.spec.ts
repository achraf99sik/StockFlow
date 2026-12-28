import 'reflect-metadata';
import { validate } from 'class-validator';
import { LogInDto } from '@auth-rbac/presentation/dtos/log-in.dto.js';
import { UpdateCategoryDto } from '@catalog/presentation/dtos/manage-categories.dto.js';
import { UpdateProductDto } from '@catalog/presentation/dtos/manage-products.dto.js';
import { UpdateWarehouseDto } from '@catalog/presentation/dtos/manage-warehouses.dto.js';

describe('contract optional fields', () => {
  it('rejects null for fields that are only optional in the contract', async () => {
    const categoryErrors = await validate(
      Object.assign(new UpdateCategoryDto(), { description: null }),
    );
    expect(categoryErrors).toHaveLength(1);
    expect(categoryErrors[0].property).toBe('description');

    const warehouseErrors = await validate(
      Object.assign(new UpdateWarehouseDto(), { name: null }),
    );
    expect(warehouseErrors).toHaveLength(1);
    expect(warehouseErrors[0].property).toBe('name');

    const loginErrors = await validate(
      Object.assign(new LogInDto(), {
        email: 'user@example.com',
        password: 'password123',
        organizationId: null,
      }),
    );
    expect(loginErrors).toHaveLength(1);
    expect(loginErrors[0].property).toBe('organizationId');
  });

  it('allows omitted optional fields', async () => {
    expect(
      await validate(Object.assign(new UpdateCategoryDto(), {})),
    ).toHaveLength(0);
  });

  it('allows null for contract fields that are explicitly nullable', async () => {
    const errors = await validate(
      Object.assign(new UpdateProductDto(), {
        categoryId: null,
        description: null,
        reorderLevel: null,
        unitCost: null,
      }),
    );
    expect(errors).toHaveLength(0);
  });
});
