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

export function parseCatalogCsv(csv: string): ImportProductRow[] {
  const rows = parseCsvRows(csv);
  if (rows.length < 2) {
    throw new CatalogValidationError(
      'CSV must contain a header and at least one product.',
    );
  }

  const headers = rows[0].map((header) =>
    header
      .trim()
      .replace(/^\ufeff/, '')
      .toLowerCase(),
  );
  const indexOf = (name: string): number => headers.indexOf(name);
  const required = ['name', 'sku'];
  for (const header of required) {
    if (indexOf(header) < 0) {
      throw new CatalogValidationError(
        `CSV is missing the "${header}" column.`,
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

  return rows.slice(1).map((row, rowIndex) => {
    const name = row[nameIndex]?.trim();
    const sku = row[skuIndex]?.trim();
    if (!name || !sku) {
      throw new CatalogValidationError(
        `CSV row ${rowIndex + 2} requires name and sku.`,
      );
    }

    const rawUnit = unitIndex >= 0 ? row[unitIndex]?.trim() : 'PIECE';
    const unit = (rawUnit || 'PIECE').toUpperCase();
    if (!Object.values(ProductUnit).includes(unit as ProductUnit)) {
      throw new CatalogValidationError(
        `CSV row ${rowIndex + 2} has an invalid unit.`,
      );
    }

    const rawReorderLevel =
      reorderIndex >= 0 ? row[reorderIndex]?.trim() : undefined;
    if (rawReorderLevel) {
      const reorderLevel = Number(rawReorderLevel);
      if (!Number.isFinite(reorderLevel) || reorderLevel < 0) {
        throw new CatalogValidationError(
          `CSV row ${rowIndex + 2} has an invalid reorder level.`,
        );
      }
    }

    return {
      name,
      sku,
      unit: unit as ProductUnit,
      description:
        descriptionIndex >= 0 ? row[descriptionIndex]?.trim() : undefined,
      categoryName:
        categoryIndex >= 0
          ? row[categoryIndex]?.trim() || undefined
          : undefined,
      reorderLevel: rawReorderLevel || undefined,
      unitCost:
        unitCostIndex >= 0
          ? row[unitCostIndex]?.trim() || undefined
          : undefined,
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
