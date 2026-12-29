import type {
  CatalogProduct,
  CatalogWarehouse,
} from '@catalog/api/catalog.queries.js';

export interface ProductSelectProps {
  id: string;
  name: string;
  label?: string;
  value: string;
  products: readonly CatalogProduct[];
  onChange: (value: string) => void;
  onBlur?: () => void;
}

export function ProductSelect({
  id,
  name,
  label = 'Product',
  value,
  products,
  onChange,
  onBlur,
}: ProductSelectProps) {
  return (
    <div>
      <label htmlFor={id}>{label}</label>
      <select
        id={id}
        name={name}
        value={value}
        onBlur={onBlur}
        onChange={(event) => onChange(event.target.value)}
      >
        <option value="">Select product</option>
        {products.map((product) => (
          <option key={product.id} value={product.id}>
            {product.name} ({product.sku})
          </option>
        ))}
      </select>
    </div>
  );
}

export interface WarehouseSelectProps {
  id: string;
  name: string;
  label?: string;
  value: string;
  warehouses: readonly CatalogWarehouse[];
  onChange: (value: string) => void;
  onBlur?: () => void;
}

export function WarehouseSelect({
  id,
  name,
  label = 'Warehouse',
  value,
  warehouses,
  onChange,
  onBlur,
}: WarehouseSelectProps) {
  return (
    <div>
      <label htmlFor={id}>{label}</label>
      <select
        id={id}
        name={name}
        value={value}
        onBlur={onBlur}
        onChange={(event) => onChange(event.target.value)}
      >
        <option value="">Select warehouse</option>
        {warehouses.map((warehouse) => (
          <option key={warehouse.id} value={warehouse.id}>
            {warehouse.name} ({warehouse.code})
          </option>
        ))}
      </select>
    </div>
  );
}
