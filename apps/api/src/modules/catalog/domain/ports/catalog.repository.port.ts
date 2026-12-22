import type { ProductUnit } from '@prisma/types/enums.js';

export const CATALOG_AVAILABILITIES = ['ACTIVE', 'ARCHIVED', 'ALL'] as const;

export type CatalogAvailability = (typeof CATALOG_AVAILABILITIES)[number];

export interface CatalogCategoryRecord {
  id: string;
  organizationId: string;
  name: string;
  description: string | null;
  createdAt: Date;
  updatedAt: Date;
  deletedAt: Date | null;
}

export interface CatalogBarcodeRecord {
  id: string;
  organizationId: string;
  productId: string;
  barcode: string;
  createdAt: Date;
}

export interface CatalogProductRecord {
  id: string;
  organizationId: string;
  categoryId: string | null;
  sku: string;
  name: string;
  description: string | null;
  unit: ProductUnit;
  reorderLevel: string | null;
  unitCost: string | null;
  isActive: boolean;
  version: number;
  createdAt: Date;
  updatedAt: Date;
  deletedAt: Date | null;
  barcodes: CatalogBarcodeRecord[];
}

export interface CatalogWarehouseRecord {
  id: string;
  organizationId: string;
  code: string;
  name: string;
  description: string | null;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
  deletedAt: Date | null;
}

export interface CatalogWarehouseStockRecord {
  id: string;
  organizationId: string;
  productId: string;
  warehouseId: string;
  productSku: string;
  productName: string;
  productUnit: ProductUnit;
  quantity: string;
  version: number;
  updatedAt: Date;
}

export interface CatalogPage<T> {
  items: T[];
  total: number;
  page: number;
  limit: number;
}

export interface CreateCategoryInput {
  organizationId: string;
  name: string;
  description?: string;
}

export interface UpdateCategoryInput {
  organizationId: string;
  categoryId: string;
  name?: string;
  description?: string;
}

export interface CreateProductInput {
  organizationId: string;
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
  organizationId: string;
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

export interface ListProductsFilter {
  organizationId: string;
  query?: string;
  categoryId?: string;
  availability: CatalogAvailability;
  page: number;
  limit: number;
}

export interface ImportProductRow {
  sku: string;
  name: string;
  description?: string;
  unit: ProductUnit;
  categoryName?: string;
  reorderLevel?: string;
}

export interface ImportProductsInput {
  organizationId: string;
  rows: ImportProductRow[];
}

export interface CreateWarehouseInput {
  organizationId: string;
  code: string;
  name: string;
  description?: string;
}

export interface UpdateWarehouseInput {
  organizationId: string;
  warehouseId: string;
  code?: string;
  name?: string;
  description?: string;
}

export const CATALOG_REPOSITORY = Symbol('CATALOG_REPOSITORY');

export interface CatalogRepositoryPort {
  createCategory(input: CreateCategoryInput): Promise<CatalogCategoryRecord>;
  findCategoryById(
    organizationId: string,
    categoryId: string,
  ): Promise<CatalogCategoryRecord | null>;
  listCategories(organizationId: string): Promise<CatalogCategoryRecord[]>;
  updateCategory(input: UpdateCategoryInput): Promise<CatalogCategoryRecord>;
  archiveCategory(organizationId: string, categoryId: string): Promise<void>;
  createProduct(input: CreateProductInput): Promise<CatalogProductRecord>;
  findProductById(
    organizationId: string,
    productId: string,
  ): Promise<CatalogProductRecord | null>;
  listProducts(
    filter: ListProductsFilter,
  ): Promise<CatalogPage<CatalogProductRecord>>;
  updateProduct(input: UpdateProductInput): Promise<CatalogProductRecord>;
  archiveProduct(organizationId: string, productId: string): Promise<void>;
  createBarcode(
    organizationId: string,
    productId: string,
    barcode: string,
  ): Promise<CatalogBarcodeRecord>;
  deleteBarcode(
    organizationId: string,
    productId: string,
    barcodeId: string,
  ): Promise<boolean>;
  listBarcodes(
    organizationId: string,
    productId: string,
  ): Promise<CatalogBarcodeRecord[]>;
  importProducts(input: ImportProductsInput): Promise<number>;
  createWarehouse(
    input: CreateWarehouseInput,
  ): Promise<CatalogWarehouseRecord>;
  findWarehouseById(
    organizationId: string,
    warehouseId: string,
  ): Promise<CatalogWarehouseRecord | null>;
  findActiveWarehouseById(
    organizationId: string,
    warehouseId: string,
  ): Promise<CatalogWarehouseRecord | null>;
  listWarehouses(
    organizationId: string,
  ): Promise<CatalogWarehouseRecord[]>;
  updateWarehouse(
    input: UpdateWarehouseInput,
  ): Promise<CatalogWarehouseRecord>;
  archiveWarehouse(
    organizationId: string,
    warehouseId: string,
  ): Promise<void>;
  listWarehouseStock(
    organizationId: string,
    warehouseId: string,
  ): Promise<CatalogWarehouseStockRecord[]>;
}
