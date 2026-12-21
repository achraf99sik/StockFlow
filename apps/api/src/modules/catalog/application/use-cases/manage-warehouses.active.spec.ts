import { describe, expect, it, vi } from 'vitest';
import { ManageWarehousesUseCase } from './manage-warehouses.use-case.js';
import type { CatalogRepositoryPort } from '@catalog/domain/ports/catalog.repository.port.js';
import type { CatalogAuthorizer } from '@catalog/application/services/catalog-authorizer.js';
import { CatalogNotFoundError } from '@catalog/domain/errors/catalog-domain.errors.js';

describe('ManageWarehousesUseCase active guard', () => {
  it('rejects operations against an archived warehouse', async () => {
    const repository = {
      findActiveWarehouseById: vi.fn(async () => null),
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

    await expect(
      useCase.requireActive(
        { organizationId: 'organization-id', memberId: 'member-id' },
        'warehouse-id',
      ),
    ).rejects.toBeInstanceOf(CatalogNotFoundError);
  });
});
