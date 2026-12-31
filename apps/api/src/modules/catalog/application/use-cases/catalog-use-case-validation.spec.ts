import { describe, expect, it, vi } from 'vitest';
import { ManageProductsUseCase } from './manage-products.use-case.js';
import { ManageWarehousesUseCase } from './manage-warehouses.use-case.js';
import { ManageCategoriesUseCase } from './manage-categories.use-case.js';
import { ManageBarcodesUseCase } from './manage-barcodes.use-case.js';
import type { CatalogRepositoryPort } from '@catalog/domain/ports/catalog.repository.port.js';
import type { CatalogAuthorizer } from '@catalog/application/services/catalog-authorizer.js';

const context = { organizationId: 'organization-id', memberId: 'member-id' };
const authorizer = {
  requirePermission: vi.fn(async () => undefined),
} as unknown as CatalogAuthorizer;

function createRepository() {
  const product = {
    id: 'product-id',
    organizationId: 'organization-id',
    categoryId: null,
    sku: 'SKU-1',
    name: 'Product',
    description: null,
    unit: 'PIECE' as const,
    reorderLevel: null,
    unitCost: null,
    isActive: true,
    version: 0,
    createdAt: new Date(),
    updatedAt: new Date(),
    deletedAt: null,
    barcodes: [],
  };
  const category = {
    id: 'category-id',
    organizationId: 'organization-id',
    name: 'Category',
    description: null,
    createdAt: new Date(),
    updatedAt: new Date(),
    deletedAt: null,
  };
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
  const repository = {
    createProduct: vi.fn(async () => product),
    findProductById: vi.fn(
      async (): Promise<typeof product | null> => product,
    ),
    findCategoryById: vi.fn(async () => category),
    updateProduct: vi.fn(async () => product),
    archiveProduct: vi.fn(async () => undefined),
    createWarehouse: vi.fn(async () => warehouse),
    findWarehouseById: vi.fn(async () => warehouse),
    findActiveWarehouseById: vi.fn(async () => warehouse),
    listWarehouses: vi.fn(async () => [warehouse]),
    updateWarehouse: vi.fn(async () => warehouse),
    archiveWarehouse: vi.fn(async () => undefined),
    listWarehouseStock: vi.fn(async () => []),
    createCategory: vi.fn(async () => category),
    listCategories: vi.fn(async () => [category]),
    updateCategory: vi.fn(async () => category),
    archiveCategory: vi.fn(async () => undefined),
    createBarcode: vi.fn(async () => ({
      id: 'barcode-id',
      organizationId: 'organization-id',
      productId: 'product-id',
      barcode: '123',
      createdAt: new Date(),
    })),
    deleteBarcode: vi.fn(async () => true),
    listBarcodes: vi.fn(async () => []),
  } satisfies Pick<
    CatalogRepositoryPort,
    | 'createProduct'
    | 'findProductById'
    | 'findCategoryById'
    | 'updateProduct'
    | 'archiveProduct'
    | 'createWarehouse'
    | 'findWarehouseById'
    | 'findActiveWarehouseById'
    | 'listWarehouses'
    | 'updateWarehouse'
    | 'archiveWarehouse'
    | 'listWarehouseStock'
    | 'createCategory'
    | 'listCategories'
    | 'updateCategory'
    | 'archiveCategory'
    | 'createBarcode'
    | 'deleteBarcode'
    | 'listBarcodes'
  >;
  return repository;
}

describe('catalog use case validation', () => {
  it('rejects empty product and category identifiers', async () => {
    const repository = createRepository();
    const products = new ManageProductsUseCase(repository, authorizer);

    await expect(
      products.create(context, {
        sku: '   ',
        name: 'Product',
        unit: 'PIECE',
      }),
    ).rejects.toMatchObject({
      code: 'CATALOG_PRODUCT_SKU_REQUIRED',
      details: { field: 'sku' },
    });
    await expect(
      products.create(context, {
        sku: 'SKU-1',
        name: '   ',
        unit: 'PIECE',
      }),
    ).rejects.toMatchObject({
      code: 'CATALOG_PRODUCT_NAME_REQUIRED',
      details: { field: 'name' },
    });
    await expect(
      products.update(context, { productId: 'product-id', sku: ' ' }),
    ).rejects.toMatchObject({
      code: 'CATALOG_PRODUCT_SKU_REQUIRED',
    });
    await expect(
      products.update(context, { productId: 'product-id', name: ' ' }),
    ).rejects.toMatchObject({
      code: 'CATALOG_PRODUCT_NAME_REQUIRED',
    });

    const categories = new ManageCategoriesUseCase(repository, authorizer);
    await expect(categories.create(context, { name: ' ' })).rejects.toMatchObject({
      code: 'CATALOG_CATEGORY_NAME_REQUIRED',
      details: { field: 'name' },
    });
    await expect(
      categories.update(context, { categoryId: 'category-id', name: '' }),
    ).rejects.toMatchObject({
      code: 'CATALOG_CATEGORY_NAME_REQUIRED',
    });
  });

  it('rejects empty warehouse codes and names', async () => {
    const repository = createRepository();
    const warehouses = new ManageWarehousesUseCase(repository, authorizer);

    await expect(
      warehouses.create(context, { code: ' ', name: 'Main' }),
    ).rejects.toMatchObject({
      code: 'CATALOG_WAREHOUSE_CODE_REQUIRED',
      details: { field: 'code' },
    });
    await expect(
      warehouses.create(context, { code: 'WH-1', name: ' ' }),
    ).rejects.toMatchObject({
      code: 'CATALOG_WAREHOUSE_NAME_REQUIRED',
      details: { field: 'name' },
    });
    await expect(
      warehouses.update(context, { warehouseId: 'warehouse-id', code: ' ' }),
    ).rejects.toMatchObject({
      code: 'CATALOG_WAREHOUSE_CODE_REQUIRED',
    });
    await expect(
      warehouses.update(context, { warehouseId: 'warehouse-id', name: ' ' }),
    ).rejects.toMatchObject({
      code: 'CATALOG_WAREHOUSE_NAME_REQUIRED',
    });
  });

  it('rejects empty barcodes and reports resource-specific not found codes', async () => {
    const repository = createRepository();
    const barcodes = new ManageBarcodesUseCase(repository, authorizer);
    await expect(
      barcodes.create(context, 'product-id', '   '),
    ).rejects.toMatchObject({
      code: 'CATALOG_BARCODE_REQUIRED',
      details: { field: 'barcode' },
    });

    repository.findProductById.mockResolvedValue(null);
    await expect(barcodes.list(context, 'product-id')).rejects.toMatchObject({
      code: 'CATALOG_PRODUCT_NOT_FOUND',
    });
  });
});
