import { Injectable, Optional } from '@nestjs/common';
import { Prisma } from '@prisma/types/client.js';
import { PrismaService } from '@prisma/prisma.service.js';
import { CacheService } from '@shared/cache/cache.service.js';
import {
  CACHE_NAMESPACES,
  type CacheNamespace,
  cacheTtl,
} from '@shared/cache/cache.config.js';
import {
  type CatalogRepositoryPort,
  type CreateCategoryInput,
  type CreateProductInput,
  type CreateWarehouseInput,
  type ImportProductsInput,
  type ListProductsFilter,
  type UpdateCategoryInput,
  type UpdateProductInput,
  type UpdateWarehouseInput,
} from '@catalog/domain/ports/catalog.repository.port.js';
import {
  CatalogConflictError,
  CatalogNotFoundError,
} from '@catalog/domain/errors/catalog-domain.errors.js';
import { trimOptionalText } from '@shared/text/normalize.js';
import { PrismaCatalogMapper } from './prisma-catalog.mapper.js';

@Injectable()
export class PrismaCatalogRepository implements CatalogRepositoryPort {
  constructor(
    private readonly prisma: PrismaService,
    @Optional() private readonly cache?: CacheService,
  ) {}

  async createCategory(input: CreateCategoryInput) {
    try {
      const row = await this.prisma.category.create({
        data: {
          organizationId: input.organizationId,
          name: input.name.trim(),
          description: trimOptionalText(input.description),
        },
      });
      const category = PrismaCatalogMapper.toCategory(row);
      await this.invalidateCatalogCaches(input.organizationId);
      return category;
    } catch (error) {
      this.throwConflict(error, 'Category');
    }
  }

  async findCategoryById(organizationId: string, categoryId: string) {
    return this.cachedRead(
      organizationId,
      `catalog:${organizationId}:category:${categoryId}`,
      CACHE_NAMESPACES.CATALOG,
      cacheTtl.catalog(),
      async () => {
        const row = await this.prisma.category.findFirst({
          where: { id: categoryId, organizationId, deletedAt: null },
        });
        return row ? PrismaCatalogMapper.toCategory(row) : null;
      },
    );
  }

  async listCategories(organizationId: string) {
    return this.cachedRead(
      organizationId,
      `catalog:${organizationId}:categories`,
      CACHE_NAMESPACES.CATALOG,
      cacheTtl.catalog(),
      async () => {
        const rows = await this.prisma.category.findMany({
          where: { organizationId, deletedAt: null },
          orderBy: { name: 'asc' },
        });
        return rows.map(PrismaCatalogMapper.toCategory);
      },
    );
  }

  async updateCategory(input: UpdateCategoryInput) {
    try {
      const row = await this.prisma.category.update({
        where: {
          id_organizationId: {
            id: input.categoryId,
            organizationId: input.organizationId,
          },
        },
        data: {
          name: input.name?.trim(),
          description: trimOptionalText(input.description),
        },
      });
      const category = PrismaCatalogMapper.toCategory(row);
      await this.invalidateCatalogCaches(input.organizationId);
      return category;
    } catch (error) {
      this.throwConflict(error, 'Category');
    }
  }

  async archiveCategory(organizationId: string, categoryId: string) {
    try {
      await this.prisma.category.update({
        where: {
          id_organizationId: { id: categoryId, organizationId },
        },
        data: { deletedAt: new Date() },
      });
      await this.invalidateCatalogCaches(organizationId);
    } catch (error) {
      this.throwNotFound(error, 'Category');
    }
  }

  async createProduct(input: CreateProductInput) {
    try {
      const row = await this.prisma.product.create({
        data: {
          organizationId: input.organizationId,
          categoryId: input.categoryId,
          sku: input.sku.trim(),
          name: input.name.trim(),
          description: input.description?.trim(),
          unit: input.unit,
          reorderLevel: input.reorderLevel ?? null,
          unitCost: input.unitCost ?? null,
          isActive: input.isActive ?? true,
        },
        include: { barcodes: true },
      });
      const product = PrismaCatalogMapper.toProduct(row);
      await this.invalidateCatalogCaches(input.organizationId);
      return product;
    } catch (error) {
      this.throwConflict(error, 'Product');
    }
  }

  async findProductById(organizationId: string, productId: string) {
    return this.cachedRead(
      organizationId,
      `catalog:${organizationId}:product:${productId}`,
      CACHE_NAMESPACES.CATALOG,
      cacheTtl.catalog(),
      async () => {
        const row = await this.prisma.product.findFirst({
          where: { id: productId, organizationId, deletedAt: null },
          include: { barcodes: true },
        });
        return row ? PrismaCatalogMapper.toProduct(row) : null;
      },
    );
  }

  async listProducts(filter: ListProductsFilter) {
    const key = `catalog:${filter.organizationId}:products:${JSON.stringify({
      query: filter.query ?? null,
      categoryId: filter.categoryId ?? null,
      availability: filter.availability,
      page: filter.page,
      limit: filter.limit,
    })}`;
    return this.cachedRead(
      filter.organizationId,
      key,
      CACHE_NAMESPACES.CATALOG,
      cacheTtl.catalog(),
      async () => {
        const where: Prisma.ProductWhereInput = {
          organizationId: filter.organizationId,
        };
        const and: Prisma.ProductWhereInput[] = [];

        if (filter.query) {
          and.push({
            OR: [
              { name: { contains: filter.query, mode: 'insensitive' } },
              { sku: { contains: filter.query, mode: 'insensitive' } },
            ],
          });
        }
        if (filter.categoryId) {
          where.categoryId = filter.categoryId;
        }
        if (filter.availability === 'ACTIVE') {
          where.deletedAt = null;
          where.isActive = true;
        } else if (filter.availability === 'ARCHIVED') {
          and.push({
            OR: [{ deletedAt: { not: null } }, { isActive: false }],
          });
        }
        if (and.length > 0) {
          where.AND = and;
        }

        const [rows, total] = await Promise.all([
          this.prisma.product.findMany({
            where,
            include: { barcodes: true },
            orderBy: { name: 'asc' },
            skip: (filter.page - 1) * filter.limit,
            take: filter.limit,
          }),
          this.prisma.product.count({ where }),
        ]);

        return {
          items: rows.map(PrismaCatalogMapper.toProduct),
          total,
          page: filter.page,
          limit: filter.limit,
        };
      },
    );
  }

  async updateProduct(input: UpdateProductInput) {
    try {
      const row = await this.prisma.product.update({
        where: {
          id_organizationId: {
            id: input.productId,
            organizationId: input.organizationId,
          },
        },
        data: {
          categoryId: input.categoryId,
          sku: input.sku?.trim(),
          name: input.name?.trim(),
          description: trimOptionalText(input.description),
          unit: input.unit,
          reorderLevel: input.reorderLevel,
          unitCost: input.unitCost,
          isActive: input.isActive,
          version: { increment: 1 },
        },
        include: { barcodes: true },
      });
      const product = PrismaCatalogMapper.toProduct(row);
      await this.invalidateCatalogCaches(input.organizationId);
      return product;
    } catch (error) {
      this.throwConflict(error, 'Product');
    }
  }

  async archiveProduct(organizationId: string, productId: string) {
    try {
      await this.prisma.product.update({
        where: {
          id_organizationId: { id: productId, organizationId },
        },
        data: {
          deletedAt: new Date(),
          isActive: false,
          version: { increment: 1 },
        },
      });
      await this.invalidateCatalogCaches(organizationId);
    } catch (error) {
      this.throwNotFound(error, 'Product');
    }
  }

  async createBarcode(
    organizationId: string,
    productId: string,
    barcode: string,
  ) {
    try {
      const row = await this.prisma.productBarcode.create({
        data: {
          organizationId,
          productId,
          barcode: barcode.trim(),
        },
      });
      const created = PrismaCatalogMapper.toBarcode(row);
      await this.invalidateCatalogCaches(organizationId);
      return created;
    } catch (error) {
      this.throwConflict(error, 'Barcode');
    }
  }

  async deleteBarcode(
    organizationId: string,
    productId: string,
    barcodeId: string,
  ) {
    const deleted = await this.prisma.productBarcode.deleteMany({
      where: { id: barcodeId, organizationId, productId },
    });
    if (deleted.count === 1) {
      await this.invalidateCatalogCaches(organizationId);
    }
    return deleted.count === 1;
  }

  async listBarcodes(organizationId: string, productId: string) {
    return this.cachedRead(
      organizationId,
      `catalog:${organizationId}:barcodes:${productId}`,
      CACHE_NAMESPACES.CATALOG,
      cacheTtl.catalog(),
      async () => {
        const rows = await this.prisma.productBarcode.findMany({
          where: { organizationId, productId },
          orderBy: { createdAt: 'asc' },
        });
        return rows.map(PrismaCatalogMapper.toBarcode);
      },
    );
  }

  async importProducts(input: ImportProductsInput) {
    const imported = await this.prisma.$transaction(async (tx) => {
      let importedCount = 0;

      for (const row of input.rows) {
        let categoryId: string | null = null;
        if (row.categoryName) {
          const category = await tx.category.upsert({
            where: {
              organizationId_name: {
                organizationId: input.organizationId,
                name: row.categoryName,
              },
            },
            create: {
              organizationId: input.organizationId,
              name: row.categoryName,
            },
            update: {},
            select: { id: true },
          });
          categoryId = category.id;
        }

        await tx.product.upsert({
          where: {
            organizationId_sku: {
              organizationId: input.organizationId,
              sku: row.sku,
            },
          },
          create: {
            organizationId: input.organizationId,
            categoryId,
            sku: row.sku,
            name: row.name,
            description: row.description,
            unit: row.unit,
            unitCost: row.unitCost,
            reorderLevel: row.reorderLevel ?? null,
            isActive: true,
          },
          update: {
            categoryId,
            name: row.name,
            description: row.description,
            unit: row.unit,
            unitCost: row.unitCost,
            reorderLevel: row.reorderLevel ?? null,
            isActive: true,
            deletedAt: null,
            version: { increment: 1 },
          },
        });
        importedCount += 1;
      }

      return importedCount;
    });
    await this.invalidateCatalogCaches(input.organizationId);
    return imported;
  }

  async createWarehouse(input: CreateWarehouseInput) {
    try {
      const row = await this.prisma.warehouse.create({
        data: {
          organizationId: input.organizationId,
          code: input.code.trim(),
          name: input.name.trim(),
          description: input.description?.trim(),
        },
      });
      const warehouse = PrismaCatalogMapper.toWarehouse(row);
      await this.invalidateCatalogCaches(input.organizationId);
      return warehouse;
    } catch (error) {
      this.throwConflict(error, 'Warehouse');
    }
  }

  async findWarehouseById(organizationId: string, warehouseId: string) {
    return this.cachedRead(
      organizationId,
      `catalog:${organizationId}:warehouse:${warehouseId}`,
      CACHE_NAMESPACES.CATALOG,
      cacheTtl.catalog(),
      async () => {
        const row = await this.prisma.warehouse.findFirst({
          where: { id: warehouseId, organizationId },
        });
        return row ? PrismaCatalogMapper.toWarehouse(row) : null;
      },
    );
  }

  async findActiveWarehouseById(organizationId: string, warehouseId: string) {
    return this.cachedRead(
      organizationId,
      `catalog:${organizationId}:active-warehouse:${warehouseId}`,
      CACHE_NAMESPACES.CATALOG,
      cacheTtl.catalog(),
      async () => {
        const row = await this.prisma.warehouse.findFirst({
          where: {
            id: warehouseId,
            organizationId,
            isActive: true,
            deletedAt: null,
          },
        });
        return row ? PrismaCatalogMapper.toWarehouse(row) : null;
      },
    );
  }

  async listWarehouses(organizationId: string) {
    return this.cachedRead(
      organizationId,
      `catalog:${organizationId}:warehouses`,
      CACHE_NAMESPACES.CATALOG,
      cacheTtl.catalog(),
      async () => {
        const rows = await this.prisma.warehouse.findMany({
          where: {
            organizationId,
            isActive: true,
            deletedAt: null,
          },
          orderBy: { name: 'asc' },
        });
        return rows.map(PrismaCatalogMapper.toWarehouse);
      },
    );
  }

  async updateWarehouse(input: UpdateWarehouseInput) {
    try {
      const row = await this.prisma.warehouse.update({
        where: {
          id_organizationId: {
            id: input.warehouseId,
            organizationId: input.organizationId,
          },
        },
        data: {
          code: input.code?.trim(),
          name: input.name?.trim(),
          description: trimOptionalText(input.description),
        },
      });
      const warehouse = PrismaCatalogMapper.toWarehouse(row);
      await this.invalidateCatalogCaches(input.organizationId);
      return warehouse;
    } catch (error) {
      this.throwConflict(error, 'Warehouse');
    }
  }

  async archiveWarehouse(organizationId: string, warehouseId: string) {
    try {
      await this.prisma.warehouse.update({
        where: {
          id_organizationId: { id: warehouseId, organizationId },
        },
        data: {
          isActive: false,
          deletedAt: new Date(),
        },
      });
      await this.invalidateCatalogCaches(organizationId);
    } catch (error) {
      this.throwNotFound(error, 'Warehouse');
    }
  }

  async listWarehouseStock(organizationId: string, warehouseId: string) {
    return this.cachedRead(
      organizationId,
      `warehouse-stock:${organizationId}:${warehouseId}`,
      CACHE_NAMESPACES.WAREHOUSE_STOCK,
      cacheTtl.warehouseStock(),
      async () => {
        const rows = await this.prisma.stockBalance.findMany({
          where: {
            organizationId,
            warehouseId,
            quantity: { gt: 0 },
            product: {
              isActive: true,
              deletedAt: null,
            },
          },
          include: {
            product: {
              select: {
                sku: true,
                name: true,
                unit: true,
              },
            },
          },
          orderBy: {
            product: { name: 'asc' },
          },
        });
        return rows.map(PrismaCatalogMapper.toWarehouseStock);
      },
    );
  }

  private async cachedRead<T>(
    organizationId: string,
    key: string,
    namespace: CacheNamespace,
    ttlSeconds: number,
    loader: () => Promise<T>,
  ): Promise<T> {
    if (!this.cache) return loader();
    return this.cache.getOrSet({
      key,
      ttlSeconds,
      scope: { namespace, organizationId },
      loader,
    });
  }

  private async invalidateCatalogCaches(organizationId: string): Promise<void> {
    if (!this.cache) return;
    await Promise.all([
      this.cache.invalidateScope(CACHE_NAMESPACES.CATALOG, organizationId),
      this.cache.invalidateScope(
        CACHE_NAMESPACES.WAREHOUSE_STOCK,
        organizationId,
      ),
      this.cache.invalidateScope(CACHE_NAMESPACES.INVENTORY, organizationId),
      this.cache.invalidateScope(CACHE_NAMESPACES.REPORTING, organizationId),
    ]);
  }

  private throwConflict(error: unknown, resource: string): never {
    const e = error as { code?: string };
    if (e.code === 'P2002') {
      throw new CatalogConflictError(resource);
    }
    if (e.code === 'P2025') {
      throw new CatalogNotFoundError(resource);
    }
    throw error;
  }

  private throwNotFound(error: unknown, resource: string): never {
    const e = error as { code?: string };
    if (e.code === 'P2025') {
      throw new CatalogNotFoundError(resource);
    }
    throw error;
  }
}
