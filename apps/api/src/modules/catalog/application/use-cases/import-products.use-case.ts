import { Inject, Injectable } from '@nestjs/common';
import { ProductUnit } from '@prisma/types/enums.js';
import {
  CATALOG_REPOSITORY,
  type CatalogRepositoryPort,
  type ImportProductRow,
} from '@catalog/domain/ports/catalog.repository.port.js';
import {
  CatalogAuthorizer,
  type CatalogActorContext,
} from '@catalog/application/services/catalog-authorizer.js';
import { CatalogValidationError } from '@catalog/domain/errors/catalog-domain.errors.js';
import { isValidDecimalString } from '@shared/validation/values.js';

interface ImportProductsInput {
  csv: string;
}

function parseCsvRows(csv: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = '';
  let quoted = false;

  for (let index = 0; index < csv.length; index += 1) {
    const char = csv[index];

    if (quoted) {
      if (char === '"' && csv[index + 1] === '"') {
        field += '"';
        index += 1;
      } else if (char === '"') {
        quoted = false;
      } else {
        field += char;
      }
      continue;
    }

    if (char === '"') {
      quoted = true;
    } else if (char === ',') {
      row.push(field);
      field = '';
    } else if (char === '\n') {
      row.push(field);
      rows.push(row);
      row = [];
      field = '';
    } else if (char !== '\r') {
      field += char;
    }
  }

  if (quoted) {
    throw new CatalogValidationError('CSV contains an unterminated quote.');
  }
  if (field.length > 0 || row.length > 0) {
    row.push(field);
    rows.push(row);
  }

  return rows.filter((candidate) =>
    candidate.some((value) => value.trim().length > 0),
  );
}

const MAX_IMPORT_ROWS = 10_000;

function parseCsvDecimal(
  rawValue: string,
  rowNumber: number,
  column: string,
): string {
  if (!isValidDecimalString(rawValue, 3)) {
    throw new CatalogValidationError(
      `CSV row ${rowNumber} has an invalid ${column}.`,
      { row: rowNumber, column },
      'CATALOG_IMPORT_INVALID_NUMBER',
    );
  }
  const numeric = Number(rawValue);
  if (!Number.isFinite(numeric) || numeric < 0) {
    throw new CatalogValidationError(
      `CSV row ${rowNumber} has an invalid ${column}.`,
      { row: rowNumber, column },
      'CATALOG_IMPORT_INVALID_NUMBER',
    );
  }
  return rawValue;
}

export function parseCatalogCsv(csv: string): ImportProductRow[] {
  const rows = parseCsvRows(csv);
  if (rows.length < 2) {
    throw new CatalogValidationError(
      'CSV must contain a header and at least one product.',
    );
  }
  if (rows.length - 1 > MAX_IMPORT_ROWS) {
    throw new CatalogValidationError(
      `CSV can contain at most ${MAX_IMPORT_ROWS.toLocaleString('en-US')} product rows.`,
      { maxRows: MAX_IMPORT_ROWS, rowCount: rows.length - 1 },
      'CATALOG_IMPORT_TOO_MANY_ROWS',
    );
  }

  const headers = rows[0].map((header) =>
    header
      .trim()
      .replace(/^\ufeff/, '')
      .toLowerCase(),
  );
  const duplicateHeaders = headers.filter(
    (header, index) => header.length > 0 && headers.indexOf(header) !== index,
  );
  if (duplicateHeaders.length > 0) {
    throw new CatalogValidationError(
      `CSV contains duplicate columns: ${[...new Set(duplicateHeaders)].join(', ')}.`,
      { columns: [...new Set(duplicateHeaders)] },
      'CATALOG_IMPORT_DUPLICATE_COLUMN',
    );
  }
  const indexOf = (name: string): number => headers.indexOf(name);
  const required = ['name', 'sku'];
  for (const header of required) {
    if (indexOf(header) < 0) {
      throw new CatalogValidationError(
        `CSV is missing the "${header}" column.`,
        { column: header },
        'CATALOG_IMPORT_MISSING_COLUMN',
      );
    }
  }

  const nameIndex = indexOf('name');
  const skuIndex = indexOf('sku');
  const unitIndex = indexOf('unit');
  const unitCostIndex = indexOf('unitcost');
  const descriptionIndex = indexOf('description');
  const categoryIndex =
    indexOf('category') >= 0 ? indexOf('category') : indexOf('categoryname');
  const reorderIndex =
    indexOf('reorderlevel') >= 0
      ? indexOf('reorderlevel')
      : indexOf('minimumstocklevel');

  const seenSkus = new Map<string, number>();
  return rows.slice(1).map((row, rowIndex) => {
    const rowNumber = rowIndex + 2;
    if (row.length > headers.length) {
      const extraValues = row
        .slice(headers.length)
        .filter((value) => value.trim().length > 0);
      if (extraValues.length > 0) {
        throw new CatalogValidationError(
          `CSV row ${rowNumber} has more columns than the header.`,
          { row: rowNumber, expectedColumns: headers.length },
          'CATALOG_IMPORT_COLUMN_MISMATCH',
        );
      }
    }

    const name = row[nameIndex]?.trim();
    const sku = row[skuIndex]?.trim();
    if (!name || !sku) {
      throw new CatalogValidationError(
        `CSV row ${rowNumber} requires name and sku.`,
        { row: rowNumber },
        'CATALOG_IMPORT_REQUIRED_FIELDS',
      );
    }
    if (name.length > 200) {
      throw new CatalogValidationError(
        `CSV row ${rowNumber} product name must be 200 characters or fewer.`,
        { row: rowNumber, column: 'name', maxLength: 200 },
        'CATALOG_IMPORT_FIELD_TOO_LONG',
      );
    }
    if (sku.length > 100) {
      throw new CatalogValidationError(
        `CSV row ${rowNumber} SKU must be 100 characters or fewer.`,
        { row: rowNumber, column: 'sku', maxLength: 100 },
        'CATALOG_IMPORT_FIELD_TOO_LONG',
      );
    }
    const normalizedSku = sku.toLowerCase();
    const firstRow = seenSkus.get(normalizedSku);
    if (firstRow !== undefined) {
      throw new CatalogValidationError(
        `CSV row ${rowNumber} duplicates SKU "${sku}" from row ${firstRow}.`,
        { row: rowNumber, duplicateOf: firstRow, column: 'sku' },
        'CATALOG_IMPORT_DUPLICATE_SKU',
      );
    }
    seenSkus.set(normalizedSku, rowNumber);

    const rawUnit = unitIndex >= 0 ? row[unitIndex]?.trim() : 'PIECE';
    const unit = (rawUnit || 'PIECE').toUpperCase();
    if (!Object.values(ProductUnit).includes(unit as ProductUnit)) {
      throw new CatalogValidationError(
        `CSV row ${rowNumber} has an invalid unit.`,
        { row: rowNumber, column: 'unit', value: rawUnit },
        'CATALOG_IMPORT_INVALID_UNIT',
      );
    }

    const description =
      descriptionIndex >= 0 ? row[descriptionIndex]?.trim() : undefined;
    if (description && description.length > 2000) {
      throw new CatalogValidationError(
        `CSV row ${rowNumber} description must be 2000 characters or fewer.`,
        { row: rowNumber, column: 'description', maxLength: 2000 },
        'CATALOG_IMPORT_FIELD_TOO_LONG',
      );
    }
    const categoryName =
      categoryIndex >= 0 ? row[categoryIndex]?.trim() || undefined : undefined;
    if (categoryName && categoryName.length > 200) {
      throw new CatalogValidationError(
        `CSV row ${rowNumber} category name must be 200 characters or fewer.`,
        { row: rowNumber, column: 'category', maxLength: 200 },
        'CATALOG_IMPORT_FIELD_TOO_LONG',
      );
    }

    const rawReorderLevel =
      reorderIndex >= 0 ? row[reorderIndex]?.trim() : undefined;
    const reorderLevel = rawReorderLevel
      ? parseCsvDecimal(rawReorderLevel, rowNumber, 'reorder level')
      : undefined;
    const rawUnitCost =
      unitCostIndex >= 0 ? row[unitCostIndex]?.trim() : undefined;
    const unitCost = rawUnitCost
      ? parseCsvDecimal(rawUnitCost, rowNumber, 'unit cost')
      : undefined;

    return {
      name,
      sku,
      unit: unit as ProductUnit,
      description,
      categoryName,
      reorderLevel,
      unitCost,
    };
  });
}

@Injectable()
export class ImportProductsUseCase {
  constructor(
    @Inject(CATALOG_REPOSITORY)
    private readonly catalogRepository: Pick<
      CatalogRepositoryPort,
      'importProducts'
    >,
    private readonly authorizer: CatalogAuthorizer,
  ) {}

  async execute(
    context: CatalogActorContext,
    input: ImportProductsInput,
  ): Promise<number> {
    await this.authorizer.requirePermission(context, 'catalog.write');
    const rows = parseCatalogCsv(input.csv);
    return this.catalogRepository.importProducts({
      organizationId: context.organizationId,
      rows,
    });
  }
}
