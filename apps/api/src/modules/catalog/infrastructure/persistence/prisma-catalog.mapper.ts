import { Prisma } from '@prisma/types/client.js';
import type {
  CategoryModel,
  ProductBarcodeModel,
  WarehouseModel,
} from '@prisma/types/models.js';
import type {
  CatalogBarcodeRecord,
  CatalogCategoryRecord,
  CatalogProductRecord,
  CatalogWarehouseRecord,
  CatalogWarehouseStockRecord,
} from '@catalog/domain/ports/catalog.repository.port.js';

interface CatalogProductRow {
  id: string;
  organizationId: string;
  categoryId: string | null;
  sku: string;
  name: string;
  description: string | null;
  unit: CatalogProductRecord['unit'];
  reorderLevel: Prisma.Decimal | null;
  unitCost: Prisma.Decimal | null;
  isActive: boolean;
  version: number;
  createdAt: Date;
  updatedAt: Date;
  deletedAt: Date | null;
  barcodes?: Array<{
    id: string;
    organizationId: string;
    productId: string;
    barcode: string;
    createdAt: Date;
  }>;
}

interface CatalogWarehouseStockRow {
  id: string;
  organizationId: string;
  productId: string;
  warehouseId: string;
  quantity: Prisma.Decimal;
  version: number;
  updatedAt: Date;
  product: {
    sku: string;
    name: string;
    unit: CatalogProductRecord['unit'];
  };
}

export class PrismaCatalogMapper {
  static toCategory(row: CategoryModel): CatalogCategoryRecord {
    return {
      id: row.id,
      organizationId: row.organizationId,
      name: row.name,
      description: row.description,
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
      deletedAt: row.deletedAt,
    };
  }

  static toBarcode(row: ProductBarcodeModel): CatalogBarcodeRecord {
    return {
      id: row.id,
      organizationId: row.organizationId,
      productId: row.productId,
      barcode: row.barcode,
      createdAt: row.createdAt,
    };
  }

  static toProduct(row: CatalogProductRow): CatalogProductRecord {
    return {
      id: row.id,
      organizationId: row.organizationId,
      categoryId: row.categoryId,
      sku: row.sku,
      name: row.name,
      description: row.description,
      unit: row.unit,
      reorderLevel: row.reorderLevel?.toString() ?? null,
      unitCost: row.unitCost?.toString() ?? null,
      isActive: row.isActive,
      version: row.version,
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
      deletedAt: row.deletedAt,
      barcodes: (row.barcodes ?? []).map((barcode) =>
        PrismaCatalogMapper.toBarcode(barcode),
      ),
    };
  }

  static toWarehouse(row: WarehouseModel): CatalogWarehouseRecord {
    return {
      id: row.id,
      organizationId: row.organizationId,
      code: row.code,
      name: row.name,
      description: row.description,
      isActive: row.isActive,
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
      deletedAt: row.deletedAt,
    };
  }

  static toWarehouseStock(
    row: CatalogWarehouseStockRow,
  ): CatalogWarehouseStockRecord {
    return {
      id: row.id,
      organizationId: row.organizationId,
      productId: row.productId,
      warehouseId: row.warehouseId,
      productSku: row.product.sku,
      productName: row.product.name,
      productUnit: row.product.unit,
      quantity: row.quantity.toString(),
      version: row.version,
      updatedAt: row.updatedAt,
    };
  }
}
