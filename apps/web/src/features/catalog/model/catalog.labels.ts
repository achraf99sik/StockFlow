import type {
  CatalogProduct,
  CatalogWarehouse,
} from '../api/catalog.queries.js';
import { productUnitLabel } from './catalog.forms.js';

export function productLabel(
  productsById: ReadonlyMap<string, CatalogProduct>,
  productId: string,
): string {
  const product = productsById.get(productId);
  return product ? `${product.name} (${product.sku})` : `Product ${productId}`;
}

export function productUnit(
  productsById: ReadonlyMap<string, CatalogProduct>,
  productId: string,
): string {
  const product = productsById.get(productId);
  return product ? productUnitLabel(product.unit) : '';
}

export function warehouseLabel(
  warehousesById: ReadonlyMap<string, CatalogWarehouse>,
  warehouseId: string,
): string {
  const warehouse = warehousesById.get(warehouseId);
  return warehouse
    ? `${warehouse.name} (${warehouse.code})`
    : `Warehouse ${warehouseId}`;
}
