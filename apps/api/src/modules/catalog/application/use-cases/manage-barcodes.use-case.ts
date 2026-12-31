import { Inject, Injectable } from '@nestjs/common';
import {
  CATALOG_REPOSITORY,
  type CatalogBarcodeRecord,
  type CatalogRepositoryPort,
} from '@catalog/domain/ports/catalog.repository.port.js';
import {
  CatalogAuthorizer,
  type CatalogActorContext,
} from '@catalog/application/services/catalog-authorizer.js';
import {
  CatalogNotFoundError,
  CatalogValidationError,
} from '@catalog/domain/errors/catalog-domain.errors.js';

@Injectable()
export class ManageBarcodesUseCase {
  constructor(
    @Inject(CATALOG_REPOSITORY)
    private readonly catalogRepository: Pick<
      CatalogRepositoryPort,
      'findProductById' | 'createBarcode' | 'deleteBarcode' | 'listBarcodes'
    >,
    private readonly authorizer: CatalogAuthorizer,
  ) {}

  async list(
    context: CatalogActorContext,
    productId: string,
  ): Promise<CatalogBarcodeRecord[]> {
    await this.authorizer.requirePermission(context, 'catalog.read');
    await this.requireProduct(context, productId);
    return this.catalogRepository.listBarcodes(
      context.organizationId,
      productId,
    );
  }

  async create(
    context: CatalogActorContext,
    productId: string,
    barcode: string,
  ): Promise<CatalogBarcodeRecord> {
    await this.authorizer.requirePermission(context, 'catalog.write');
    await this.requireProduct(context, productId);
    const normalizedBarcode = barcode.trim();
    if (!normalizedBarcode) {
      throw new CatalogValidationError(
        'Barcode is required.',
        { field: 'barcode' },
        'CATALOG_BARCODE_REQUIRED',
      );
    }
    return this.catalogRepository.createBarcode(
      context.organizationId,
      productId,
      normalizedBarcode,
    );
  }

  async delete(
    context: CatalogActorContext,
    productId: string,
    barcodeId: string,
  ): Promise<void> {
    await this.authorizer.requirePermission(context, 'catalog.write');
    await this.requireProduct(context, productId);
    const deleted = await this.catalogRepository.deleteBarcode(
      context.organizationId,
      productId,
      barcodeId,
    );
    if (!deleted) {
      throw new CatalogNotFoundError('Barcode');
    }
  }

  private async requireProduct(
    context: CatalogActorContext,
    productId: string,
  ): Promise<void> {
    const product = await this.catalogRepository.findProductById(
      context.organizationId,
      productId,
    );
    if (!product) {
      throw new CatalogNotFoundError('Product');
    }
  }
}
