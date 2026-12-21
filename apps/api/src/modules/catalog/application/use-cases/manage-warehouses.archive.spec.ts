import { describe, expect, it, vi } from 'vitest';
import { ManageWarehousesUseCase } from './manage-warehouses.use-case.js';
import type { CatalogRepositoryPort } from '@catalog/domain/ports/catalog.repository.port.js';
import type { CatalogAuthorizer } from '@catalog/application/services/catalog-authorizer.js';

describe('ManageWarehousesUseCase archive', () => {
  it('archives an existing warehouse', async () => {
    const repository = {
      findWarehouseById: vi.fn(async () => ({
        id: 'warehouse-id',
        organizationId: 'organization-id',
        code: 'WH-1',
        name: 'Main',
        description: null,
        isActive: true,
        createdAt: new Date(),
        updatedAt: new Date(),
        deletedAt: null,
      })),
      archiveWarehouse: vi.fn(async () => undefined),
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

    await useCase.archive(
      { organizationId: 'organization-id', memberId: 'member-id' },
      'warehouse-id',
    );

    expect(repository.archiveWarehouse).toHaveBeenCalledWith(
      'organization-id',
      'warehouse-id',
    );
  });
});
