import { describe, expect, it } from 'vitest';
import { parseCatalogCsv } from './import-products.use-case.js';
import { CatalogValidationError } from '@catalog/domain/errors/catalog-domain.errors.js';

describe('parseCatalogCsv', () => {
  it('rejects invalid CSV rows', () => {
    expect(() =>
      parseCatalogCsv('name,sku,unit\nWidget,,PIECE'),
    ).toThrow(CatalogValidationError);
  });
});
