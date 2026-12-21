import { describe, expect, it, vi } from 'vitest';
import { ManageWarehousesUseCase } from './manage-warehouses.use-case.js';
import type { CatalogRepositoryPort } from '@catalog/domain/ports/catalog.repository.port.js';
import type { CatalogAuthorizer } from '@catalog/application/services/catalog-authorizer.js';

const warehouse = {
  id: 'warehouse-id',
  organizationId: 'organization-id',
  code: 'WH-1',
  name: 'Main',
  description: null,
  isActive: true,
  createdAt: new Date(),
  updatedAt: new Date(),
  deletedAt: null,
};

describe('ManageWarehousesUseCase edit', () => {
  it('updates warehouse information', async () => {
    const repository = {
      findWarehouseById: vi.fn(async () => warehouse),
      updateWarehouse: vi.fn(async (input) => ({
        ...warehouse,
        code: input.code ?? warehouse.code,
        name: input.name ?? warehouse.name,
      })),
    };
    const authorizer = {
      requirePermission: vi.fn(async () => undefined),
    } as unknown as CatalogAuthorizer;
    const useCase = new ManageWarehousesUseCase(
      repository as unknown as Pick<
        CatalogRepositoryPort,
        | 'createWarehouse'
        | 'findWarehouseById'
        | 'findActiveWarehouseById'
        | 'listWarehouses'
        | 'updateWarehouse'
        | 'archiveWarehouse'
        | 'listWarehouseStock'
      >,
      authorizer,
    );

    const result = await useCase.update(
      { organizationId: 'organization-id', memberId: 'member-id' },
      {
        warehouseId: 'warehouse-id',
        code: '  WH-2  ',
        name: '  Secondary  ',
      },
    );

    expect(result.code).toBe('WH-2');
    expect(result.name).toBe('Secondary');
    expect(repository.updateWarehouse).toHaveBeenCalledWith({
      organizationId: 'organization-id',
      warehouseId: 'warehouse-id',
      code: 'WH-2',
      name: 'Secondary',
      description: undefined,
    });
  });
});
