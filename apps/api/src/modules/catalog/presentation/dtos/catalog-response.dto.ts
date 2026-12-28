import type {
  InferSchema,
  CatalogBarcodeSchema,
  CatalogCategorySchema,
  CatalogProductSchema,
  CatalogWarehouseSchema,
  CatalogWarehouseStockSchema,
  Page,
} from '@stockflow/contracts';

export type CatalogCategoryDto = InferSchema<typeof CatalogCategorySchema>;
export type CatalogBarcodeDto = InferSchema<typeof CatalogBarcodeSchema>;
export type CatalogProductDto = InferSchema<typeof CatalogProductSchema>;
export type CatalogProductPageDto = Page<CatalogProductDto>;
export type CatalogWarehouseDto = InferSchema<typeof CatalogWarehouseSchema>;
export type CatalogWarehouseStockDto = InferSchema<
  typeof CatalogWarehouseStockSchema
>;
