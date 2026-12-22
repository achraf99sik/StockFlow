import type {
  CatalogBarcodeRecord,
  CatalogCategoryRecord,
  CatalogPage,
  CatalogProductRecord,
  CatalogWarehouseRecord,
  CatalogWarehouseStockRecord,
} from '@catalog/domain/ports/catalog.repository.port.js';
import type {
  CatalogBarcodeDto,
  CatalogCategoryDto,
  CatalogProductDto,
  CatalogProductPageDto,
  CatalogWarehouseDto,
  CatalogWarehouseStockDto,
} from '../dtos/catalog-response.dto.js';

export function toCatalogCategoryDto(
  category: CatalogCategoryRecord,
): CatalogCategoryDto {
  return {
    id: category.id,
    name: category.name,
    description: category.description,
    createdAt: category.createdAt.toISOString(),
    updatedAt: category.updatedAt.toISOString(),
    deletedAt: category.deletedAt?.toISOString() ?? null,
  };
}

export function toCatalogBarcodeDto(
  barcode: CatalogBarcodeRecord,
): CatalogBarcodeDto {
  return {
    id: barcode.id,
    productId: barcode.productId,
    barcode: barcode.barcode,
    createdAt: barcode.createdAt.toISOString(),
  };
}

export function toCatalogProductDto(
  product: CatalogProductRecord,
): CatalogProductDto {
  return {
    id: product.id,
    categoryId: product.categoryId,
    sku: product.sku,
    name: product.name,
    description: product.description,
    unit: product.unit,
    reorderLevel: product.reorderLevel,
    unitCost: product.unitCost,
    isActive: product.isActive,
    version: product.version,
    createdAt: product.createdAt.toISOString(),
    updatedAt: product.updatedAt.toISOString(),
    deletedAt: product.deletedAt?.toISOString() ?? null,
    barcodes: product.barcodes.map(toCatalogBarcodeDto),
  };
}

export function toCatalogProductPageDto(
  page: CatalogPage<CatalogProductRecord>,
): CatalogProductPageDto {
  return {
    items: page.items.map(toCatalogProductDto),
    total: page.total,
    page: page.page,
    limit: page.limit,
  };
}

export function toCatalogWarehouseDto(
  warehouse: CatalogWarehouseRecord,
): CatalogWarehouseDto {
  return {
    id: warehouse.id,
    code: warehouse.code,
    name: warehouse.name,
    description: warehouse.description,
    isActive: warehouse.isActive,
    createdAt: warehouse.createdAt.toISOString(),
    updatedAt: warehouse.updatedAt.toISOString(),
    deletedAt: warehouse.deletedAt?.toISOString() ?? null,
  };
}

export function toCatalogWarehouseStockDto(
  stock: CatalogWarehouseStockRecord,
): CatalogWarehouseStockDto {
  return {
    id: stock.id,
    productId: stock.productId,
    warehouseId: stock.warehouseId,
    productSku: stock.productSku,
    productName: stock.productName,
    productUnit: stock.productUnit,
    quantity: stock.quantity,
    version: stock.version,
    updatedAt: stock.updatedAt.toISOString(),
  };
}
