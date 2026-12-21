import { describe, expect, it, vi } from 'vitest';
import {
  ImportProductsUseCase,
  parseCatalogCsv,
} from './import-products.use-case.js';
import type { CatalogRepositoryPort } from '@catalog/domain/ports/catalog.repository.port.js';
import type { CatalogAuthorizer } from '@catalog/application/services/catalog-authorizer.js';

describe('ImportProductsUseCase', () => {
  it('parses quoted CSV fields and imports product rows', async () => {
    const csv =
      'name,sku,unit,description,category,reorderLevel\n' +
      '"Widget, large",WIDGET-1,PIECE,"A, quoted description",Tools,2.5';
    const repository = {
      importProducts: vi.fn(async () => 1),
    } satisfies Pick<CatalogRepositoryPort, 'importProducts'>;
    const authorizer = {
      requirePermission: vi.fn(async () => undefined),
    } as unknown as CatalogAuthorizer;
    const useCase = new ImportProductsUseCase(repository, authorizer);

    const rows = parseCatalogCsv(csv);
    expect(rows).toEqual([
      {
        name: 'Widget, large',
        sku: 'WIDGET-1',
        unit: 'PIECE',
        description: 'A, quoted description',
        categoryName: 'Tools',
        reorderLevel: '2.5',
      },
    ]);

    await expect(
      useCase.execute(
        { organizationId: 'organization-id', memberId: 'member-id' },
        { csv },
      ),
    ).resolves.toBe(1);
    expect(repository.importProducts).toHaveBeenCalledWith({
      organizationId: 'organization-id',
      rows,
    });
  });
});
