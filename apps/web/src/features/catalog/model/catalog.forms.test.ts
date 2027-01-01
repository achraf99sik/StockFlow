import { describe, expect, it } from 'vitest';
import {
  CategoryFormSchema,
  ProductFormSchema,
  WarehouseFormSchema,
  buildCreateCategoryBody,
  buildCreateProductBody,
  buildCreateWarehouseBody,
  buildUpdateCategoryBody,
  buildUpdateProductBody,
  buildUpdateWarehouseBody,
  generateSku,
} from './catalog.forms.js';

describe('catalog forms', () => {
  it('builds a create product body with trimmed fields and typed numbers', () => {
    const values = ProductFormSchema.parse({
      categoryId: '0190f1b2-0000-7000-8000-000000000001',
      sku: ' SKU-001 ',
      name: ' Widget ',
      description: ' A useful widget ',
      unit: 'BOX',
      reorderLevel: '5',
      unitCost: '12.5',
      isActive: true,
    });

    expect(buildCreateProductBody(values)).toEqual({
      categoryId: '0190f1b2-0000-7000-8000-000000000001',
      sku: 'SKU-001',
      name: 'Widget',
      description: 'A useful widget',
      unit: 'BOX',
      reorderLevel: 5,
      unitCost: 12.5,
      isActive: true,
    });
  });

  it('omits blank optional product fields when creating', () => {
    const values = ProductFormSchema.parse({
      categoryId: '',
      sku: 'SKU-002',
      name: 'Cable',
      description: '   ',
      unit: 'PIECE',
      reorderLevel: '',
      unitCost: '',
      isActive: false,
    });

    expect(buildCreateProductBody(values)).toEqual({
      sku: 'SKU-002',
      name: 'Cable',
      unit: 'PIECE',
      isActive: false,
    });
  });

  it('clears nullable product fields when updating', () => {
    const values = ProductFormSchema.parse({
      categoryId: '',
      sku: 'SKU-001',
      name: 'Widget',
      description: '',
      unit: 'KILOGRAM',
      reorderLevel: '',
      unitCost: '3.25',
      isActive: true,
    });

    expect(buildUpdateProductBody(values)).toEqual({
      categoryId: null,
      sku: 'SKU-001',
      name: 'Widget',
      description: null,
      unit: 'KILOGRAM',
      reorderLevel: null,
      unitCost: 3.25,
      isActive: true,
    });
  });

  it('rejects negative numbers and missing required product fields', () => {
    const result = ProductFormSchema.safeParse({
      categoryId: '',
      sku: '   ',
      name: '',
      description: '',
      unit: 'PIECE',
      reorderLevel: '-1',
      unitCost: 'not-a-number',
      isActive: true,
    });

    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues.map((issue) => issue.message)).toContain(
        'SKU is required.',
      );
      expect(result.error.issues.map((issue) => issue.message)).toContain(
        'Reorder level must be a non-negative number.',
      );
      expect(result.error.issues.map((issue) => issue.message)).toContain(
        'Unit cost must be a non-negative number.',
      );
    }
  });

  it('builds category and warehouse create/update bodies', () => {
    const categoryValues = CategoryFormSchema.parse({
      name: ' Hardware ',
      description: ' Tools and fasteners ',
    });
    expect(buildCreateCategoryBody(categoryValues)).toEqual({
      name: 'Hardware',
      description: 'Tools and fasteners',
    });
    expect(buildUpdateCategoryBody(categoryValues)).toEqual({
      name: 'Hardware',
      description: 'Tools and fasteners',
    });

    const warehouseValues = WarehouseFormSchema.parse({
      code: ' MAIN ',
      name: ' Main Warehouse ',
      description: ' Primary location ',
    });
    expect(buildCreateWarehouseBody(warehouseValues)).toEqual({
      code: 'MAIN',
      name: 'Main Warehouse',
      description: 'Primary location',
    });
    expect(buildUpdateWarehouseBody(warehouseValues)).toEqual({
      code: 'MAIN',
      name: 'Main Warehouse',
      description: 'Primary location',
    });
  });

  it('generates a SKU from the product name with a random suffix', () => {
    expect(generateSku('Blue Widget', () => 0)).toBe('BLUWID-AAAAAA');
    expect(generateSku('  ', () => 0)).toBe('SKU-AAAAAA');
    expect(
      generateSku('Extra long product name here', () => 0.999999),
    ).toMatch(/^[A-Z0-9]{8}-[A-Z0-9]{6}$/);
    expect(generateSku('Long product name', () => 0)).toMatch(
      /^[A-Z0-9]{1,8}-[A-Z0-9]{6}$/,
    );
  });
});
