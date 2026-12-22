import type { ProductUnit } from '@prisma/types/enums.js';

export interface CatalogCategoryDto {
  id: string;
  name: string;
  description: string | null;
  createdAt: string;
  updatedAt: string;
  deletedAt: string | null;
}

export interface CatalogBarcodeDto {
  id: string;
  productId: string;
  barcode: string;
  createdAt: string;
}

export interface CatalogProductDto {
  id: string;
  categoryId: string | null;
  sku: string;
  name: string;
  description: string | null;
  unit: ProductUnit;
  reorderLevel: string | null;
  unitCost: string | null;
  isActive: boolean;
  version: number;
  createdAt: string;
  updatedAt: string;
  deletedAt: string | null;
  barcodes: CatalogBarcodeDto[];
}

export interface CatalogProductPageDto {
  items: CatalogProductDto[];
  total: number;
  page: number;
  limit: number;
}

export interface CatalogWarehouseDto {
  id: string;
  code: string;
  name: string;
  description: string | null;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
  deletedAt: string | null;
}

export interface CatalogWarehouseStockDto {
  id: string;
  productId: string;
  warehouseId: string;
  productSku: string;
  productName: string;
  productUnit: ProductUnit;
  quantity: string;
  version: number;
  updatedAt: string;
}
