import { Inject, Injectable } from '@nestjs/common';
import type { ProductUnit } from '@prisma/types/enums.js';
import {
  CATALOG_REPOSITORY,
  type CatalogProductRecord,
  type CatalogRepositoryPort,
} from '@catalog/domain/ports/catalog.repository.port.js';
import {
  CatalogAuthorizer,
  type CatalogActorContext,
} from '@catalog/application/services/catalog-authorizer.js';
import { CatalogNotFoundError } from '@catalog/domain/errors/catalog-domain.errors.js';

export interface CreateProductInput {
  categoryId?: string | null;
  sku: string;
  name: string;
  description?: string | null;
  unit: ProductUnit;
  reorderLevel?: string | null;
  unitCost?: string | null;
  isActive?: boolean;
}

export interface UpdateProductInput {
  productId: string;
  categoryId?: string | null;
  sku?: string;
  name?: string;
  description?: string | null;
  unit?: ProductUnit;
  reorderLevel?: string | null;
  unitCost?: string | null;
  isActive?: boolean;
}

@Injectable()
export class ManageProductsUseCase {
  constructor(
    @Inject(CATALOG_REPOSITORY)
    private readonly catalogRepository: Pick<
      CatalogRepositoryPort,
      | 'createProduct'
      | 'findProductById'
      | 'findCategoryById'
      | 'updateProduct'
      | 'archiveProduct'
    >,
    private readonly authorizer: CatalogAuthorizer,
  ) {}

  async create(
    context: CatalogActorContext,
    input: CreateProductInput,
  ): Promise<CatalogProductRecord> {
    await this.authorizer.requirePermission(context, 'catalog.write');
    await this.requireCategory(context, input.categoryId);

    return this.catalogRepository.createProduct({
      organizationId: context.organizationId,
      categoryId: input.categoryId,
      sku: input.sku.trim(),
      name: input.name.trim(),
      description:
        input.description === undefined
          ? undefined
          : input.description === null
            ? null
            : input.description.trim(),
      unit: input.unit,
      reorderLevel: input.reorderLevel,
      unitCost: input.unitCost,
      isActive: input.isActive,
    });
  }

  async find(
    context: CatalogActorContext,
    productId: string,
  ): Promise<CatalogProductRecord> {
    await this.authorizer.requirePermission(context, 'catalog.read');
    const product = await this.catalogRepository.findProductById(
      context.organizationId,
      productId,
    );
    if (!product) {
      throw new CatalogNotFoundError('Product');
    }
    return product;
  }

  async update(
    context: CatalogActorContext,
    input: UpdateProductInput,
  ): Promise<CatalogProductRecord> {
    await this.authorizer.requirePermission(context, 'catalog.write');
    const product = await this.catalogRepository.findProductById(
      context.organizationId,
      input.productId,
    );
    if (!product) {
      throw new CatalogNotFoundError('Product');
    }
    await this.requireCategory(context, input.categoryId);

    return this.catalogRepository.updateProduct({
      organizationId: context.organizationId,
      productId: input.productId,
      categoryId: input.categoryId,
      sku: input.sku?.trim(),
      name: input.name?.trim(),
      description:
        input.description === undefined
          ? undefined
          : input.description === null
            ? null
            : input.description.trim(),
      unit: input.unit,
      reorderLevel: input.reorderLevel,
      unitCost: input.unitCost,
      isActive: input.isActive,
    });
  }

  async archive(
    context: CatalogActorContext,
    productId: string,
  ): Promise<void> {
    await this.authorizer.requirePermission(context, 'catalog.write');
    const product = await this.catalogRepository.findProductById(
      context.organizationId,
      productId,
    );
    if (!product) {
      throw new CatalogNotFoundError('Product');
    }
    await this.catalogRepository.archiveProduct(
      context.organizationId,
      productId,
    );
  }

  private async requireCategory(
    context: CatalogActorContext,
    categoryId?: string | null,
  ): Promise<void> {
    if (!categoryId) return;
    const category = await this.catalogRepository.findCategoryById(
      context.organizationId,
      categoryId,
    );
    if (!category) {
      throw new CatalogNotFoundError('Category');
    }
  }
}
