import type {
  CatalogProduct,
  CatalogWarehouse,
} from '@catalog/api/catalog.queries.js';
import { SelectField, type FormFieldState } from '@shared/ui/FormFields.js';

export interface ProductSelectProps {
  id: string;
  name: string;
  label?: string;
  field: FormFieldState<string>;
  products: readonly CatalogProduct[];
}

export function ProductSelect({
  id,
  name,
  label = 'Product',
  field,
  products,
}: ProductSelectProps) {
  return (
    <SelectField
      id={id}
      name={name}
      label={label}
      field={field}
      placeholder="Select product"
      options={products.map((product) => ({
        value: product.id,
        label: `${product.name} (${product.sku})`,
      }))}
    />
  );
}

export interface WarehouseSelectProps {
  id: string;
  name: string;
  label?: string;
  field: FormFieldState<string>;
  warehouses: readonly CatalogWarehouse[];
}

export function WarehouseSelect({
  id,
  name,
  label = 'Warehouse',
  field,
  warehouses,
}: WarehouseSelectProps) {
  return (
    <SelectField
      id={id}
      name={name}
      label={label}
      field={field}
      placeholder="Select warehouse"
      options={warehouses.map((warehouse) => ({
        value: warehouse.id,
        label: `${warehouse.name} (${warehouse.code})`,
      }))}
    />
  );
}
