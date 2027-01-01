import { describe, expect, it } from 'vitest';
import { parseCatalogCsv } from './import-products.use-case.js';
import { CatalogValidationError } from '@catalog/domain/errors/catalog-domain.errors.js';

function csvError(csv: string): CatalogValidationError {
  try {
    parseCatalogCsv(csv);
  } catch (error) {
    expect(error).toBeInstanceOf(CatalogValidationError);
    return error as CatalogValidationError;
  }
  throw new Error('Expected CSV parsing to fail.');
}

describe('parseCatalogCsv', () => {
  it('rejects invalid CSV rows', () => {
    expect(() =>
      parseCatalogCsv('name,sku,unit\nWidget,,PIECE'),
    ).toThrow(CatalogValidationError);
  });

  it('reports missing required columns with the column name', () => {
    expect(csvError('sku,unit\nA,PIECE')).toMatchObject({
      code: 'CATALOG_IMPORT_MISSING_COLUMN',
      details: { column: 'name' },
    });
    expect(csvError('name,unit\nA,PIECE')).toMatchObject({
      code: 'CATALOG_IMPORT_MISSING_COLUMN',
      details: { column: 'sku' },
    });
  });

  it('rejects duplicate columns', () => {
    expect(csvError('name,sku,sku\nA,B,C')).toMatchObject({
      code: 'CATALOG_IMPORT_DUPLICATE_COLUMN',
      details: { columns: ['sku'] },
    });
  });

  it('reports missing required row fields with the row number', () => {
    expect(csvError('name,sku\nA,\nB,B-2')).toMatchObject({
      code: 'CATALOG_IMPORT_REQUIRED_FIELDS',
      details: { row: 2 },
    });
  });

  it('rejects duplicate SKUs case-insensitively', () => {
    expect(csvError('name,sku\nA,SKU-1\nB,sku-1')).toMatchObject({
      code: 'CATALOG_IMPORT_DUPLICATE_SKU',
      details: { row: 3, duplicateOf: 2, column: 'sku' },
    });
  });

  it('rejects invalid units', () => {
    expect(csvError('name,sku,unit\nA,SKU-1,crate')).toMatchObject({
      code: 'CATALOG_IMPORT_INVALID_UNIT',
      details: { row: 2, column: 'unit', value: 'crate' },
    });
  });

  it.each([
    ['not-a-number', 'reorder level'],
    ['-1', 'reorder level'],
    ['1.2345', 'reorder level'],
    ['not-a-number', 'unit cost'],
    ['-0.5', 'unit cost'],
    ['1.2345', 'unit cost'],
  ])('rejects invalid numeric value %s for %s', (value, column) => {
    const header =
      column === 'reorder level'
        ? 'name,sku,reorderLevel'
        : 'name,sku,unitCost';
    expect(csvError(`${header}\nA,SKU-1,${value}`)).toMatchObject({
      code: 'CATALOG_IMPORT_INVALID_NUMBER',
      details: { row: 2, column },
    });
  });

  it('rejects rows with extra non-empty columns', () => {
    expect(csvError('name,sku\nA,SKU-1,extra')).toMatchObject({
      code: 'CATALOG_IMPORT_COLUMN_MISMATCH',
      details: { row: 2, expectedColumns: 2 },
    });
    expect(() => parseCatalogCsv('name,sku\nA,SKU-1,')).not.toThrow();
  });

  it('rejects overlong fields', () => {
    expect(
      csvError(`name,sku\n${'A'.repeat(201)},SKU-1`),
    ).toMatchObject({
      code: 'CATALOG_IMPORT_FIELD_TOO_LONG',
      details: { row: 2, column: 'name', maxLength: 200 },
    });
    expect(
      csvError(`name,sku\nA,${'S'.repeat(101)}`),
    ).toMatchObject({
      code: 'CATALOG_IMPORT_FIELD_TOO_LONG',
      details: { row: 2, column: 'sku', maxLength: 100 },
    });
    expect(
      csvError(`name,sku,description\nA,SKU-1,${'D'.repeat(2001)}`),
    ).toMatchObject({
      code: 'CATALOG_IMPORT_FIELD_TOO_LONG',
      details: { row: 2, column: 'description', maxLength: 2000 },
    });
    expect(
      csvError(`name,sku,category\nA,SKU-1,${'C'.repeat(201)}`),
    ).toMatchObject({
      code: 'CATALOG_IMPORT_FIELD_TOO_LONG',
      details: { row: 2, column: 'category', maxLength: 200 },
    });
  });

  it('limits the number of imported rows', () => {
    const rows = Array.from({ length: 10_001 }, (_, index) => `P${index},SKU-${index}`);
    expect(csvError(['name,sku', ...rows].join('\n'))).toMatchObject({
      code: 'CATALOG_IMPORT_TOO_MANY_ROWS',
      details: { maxRows: 10_000, rowCount: 10_001 },
    });
  });

  it('parses valid optional fields including unit cost', () => {
    expect(
      parseCatalogCsv(
        'name,sku,unit,description,category,reorderLevel,unitCost\n' +
          'Widget,SKU-1,piece, A widget ,Tools,2.500,10.125',
      ),
    ).toEqual([
      {
        name: 'Widget',
        sku: 'SKU-1',
        unit: 'PIECE',
        description: 'A widget',
        categoryName: 'Tools',
        reorderLevel: '2.500',
        unitCost: '10.125',
      },
    ]);
  });
});
