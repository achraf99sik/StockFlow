import { describe, expect, it, vi } from 'vitest';
import { ManageCategoriesUseCase } from './manage-categories.use-case.js';
import type { CatalogRepositoryPort } from '@catalog/domain/ports/catalog.repository.port.js';
import type { CatalogAuthorizer } from '@catalog/application/services/catalog-authorizer.js';

describe('ManageCategoriesUseCase', () => {
  it('creates a category for the active organization', async () => {
    const repository = {
      createCategory: vi.fn(async (input) => ({
        id: 'category-id',
        organizationId: input.organizationId,
        name: input.name,
        description: input.description ?? null,
        createdAt: new Date(),
        updatedAt: new Date(),
        deletedAt: null,
      })),
    } satisfies Pick<CatalogRepositoryPort, 'createCategory'>;
    const authorizer = {
      requirePermission: vi.fn(async () => undefined),
    } as unknown as CatalogAuthorizer;
    const useCase = new ManageCategoriesUseCase(
      repository as unknown as Pick<
        CatalogRepositoryPort,
        | 'createCategory'
        | 'findCategoryById'
        | 'listCategories'
        | 'updateCategory'
        | 'archiveCategory'
      >,
      authorizer,
    );

    const category = await useCase.create(
      { organizationId: 'organization-id', memberId: 'member-id' },
      { name: '  Tools  ', description: '  Hardware  ' },
    );

    expect(category.name).toBe('Tools');
    expect(repository.createCategory).toHaveBeenCalledWith({
      organizationId: 'organization-id',
      name: 'Tools',
      description: 'Hardware',
    });
  });
});
