import { Inject, Injectable } from '@nestjs/common';
import {
  CATALOG_REPOSITORY,
  type CatalogCategoryRecord,
  type CatalogRepositoryPort,
} from '@catalog/domain/ports/catalog.repository.port.js';
import {
  CatalogAuthorizer,
  type CatalogActorContext,
} from '@catalog/application/services/catalog-authorizer.js';
import {
  CatalogNotFoundError,
  CatalogValidationError,
} from '@catalog/domain/errors/catalog-domain.errors.js';

interface CreateCategoryInput {
  name: string;
  description?: string;
}

interface UpdateCategoryInput {
  categoryId: string;
  name?: string;
  description?: string;
}

@Injectable()
export class ManageCategoriesUseCase {
  constructor(
    @Inject(CATALOG_REPOSITORY)
    private readonly catalogRepository: Pick<
      CatalogRepositoryPort,
      | 'createCategory'
      | 'findCategoryById'
      | 'listCategories'
      | 'updateCategory'
      | 'archiveCategory'
    >,
    private readonly authorizer: CatalogAuthorizer,
  ) {}

  async list(context: CatalogActorContext): Promise<CatalogCategoryRecord[]> {
    await this.authorizer.requirePermission(context, 'catalog.read');
    return this.catalogRepository.listCategories(context.organizationId);
  }

  async create(
    context: CatalogActorContext,
    input: CreateCategoryInput,
  ): Promise<CatalogCategoryRecord> {
    await this.authorizer.requirePermission(context, 'catalog.write');
    const name = input.name.trim();
    if (!name) {
      throw new CatalogValidationError(
        'Category name is required.',
        { field: 'name' },
        'CATALOG_CATEGORY_NAME_REQUIRED',
      );
    }
    return this.catalogRepository.createCategory({
      organizationId: context.organizationId,
      name,
      description: input.description?.trim(),
    });
  }

  async update(
    context: CatalogActorContext,
    input: UpdateCategoryInput,
  ): Promise<CatalogCategoryRecord> {
    await this.authorizer.requirePermission(context, 'catalog.write');
    const category = await this.catalogRepository.findCategoryById(
      context.organizationId,
      input.categoryId,
    );
    if (!category) {
      throw new CatalogNotFoundError('Category');
    }

    const name = input.name?.trim();
    if (input.name !== undefined && !name) {
      throw new CatalogValidationError(
        'Category name cannot be empty.',
        { field: 'name' },
        'CATALOG_CATEGORY_NAME_REQUIRED',
      );
    }
    return this.catalogRepository.updateCategory({
      organizationId: context.organizationId,
      categoryId: input.categoryId,
      name,
      description: input.description?.trim(),
    });
  }

  async archive(
    context: CatalogActorContext,
    categoryId: string,
  ): Promise<void> {
    await this.authorizer.requirePermission(context, 'catalog.write');
    const category = await this.catalogRepository.findCategoryById(
      context.organizationId,
      categoryId,
    );
    if (!category) {
      throw new CatalogNotFoundError('Category');
    }
    await this.catalogRepository.archiveCategory(
      context.organizationId,
      categoryId,
    );
  }
}
