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
import {
  CatalogNotFoundError,
  CatalogValidationError,
} from '@catalog/domain/errors/catalog-domain.errors.js';
import { trimOptionalText } from '@shared/text/normalize.js';

interface CreateProductInput {
  categoryId?: string | null;
  sku: string;
  name: string;
  description?: string | null;
  unit: ProductUnit;
  reorderLevel?: string | null;
  unitCost?: string | null;
  isActive?: boolean;
}

interface UpdateProductInput {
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
    const sku = input.sku.trim();
    const name = input.name.trim();
    if (!sku) {
      throw new CatalogValidationError(
        'SKU is required.',
        { field: 'sku' },
        'CATALOG_PRODUCT_SKU_REQUIRED',
      );
    }
    if (!name) {
      throw new CatalogValidationError(
        'Product name is required.',
        { field: 'name' },
        'CATALOG_PRODUCT_NAME_REQUIRED',
      );
    }
    await this.requireCategory(context, input.categoryId);

    return this.catalogRepository.createProduct({
      organizationId: context.organizationId,
      categoryId: input.categoryId,
      sku,
      name,
      description: trimOptionalText(input.description),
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
    const sku = input.sku?.trim();
    const name = input.name?.trim();
    if (input.sku !== undefined && !sku) {
      throw new CatalogValidationError(
        'SKU cannot be empty.',
        { field: 'sku' },
        'CATALOG_PRODUCT_SKU_REQUIRED',
      );
    }
    if (input.name !== undefined && !name) {
      throw new CatalogValidationError(
        'Product name cannot be empty.',
        { field: 'name' },
        'CATALOG_PRODUCT_NAME_REQUIRED',
      );
    }
    await this.requireCategory(context, input.categoryId);

    return this.catalogRepository.updateProduct({
      organizationId: context.organizationId,
      productId: input.productId,
      categoryId: input.categoryId,
      sku,
      name,
      description: trimOptionalText(input.description),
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
