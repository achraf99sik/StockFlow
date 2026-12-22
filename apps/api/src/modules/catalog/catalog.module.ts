import { Module } from '@nestjs/common';
import { AuthRbacModule } from '@auth-rbac/auth-rbac.module.js';
import { CATALOG_REPOSITORY } from './domain/ports/catalog.repository.port.js';
import { PrismaCatalogRepository } from './infrastructure/persistence/prisma-catalog.repository.js';
import { CatalogController } from './presentation/catalog.controller.js';
import { CatalogAuthorizer } from './application/services/catalog-authorizer.js';
import { ManageCategoriesUseCase } from './application/use-cases/manage-categories.use-case.js';
import { ManageProductsUseCase } from './application/use-cases/manage-products.use-case.js';
import { ManageBarcodesUseCase } from './application/use-cases/manage-barcodes.use-case.js';
import { SearchProductsUseCase } from './application/use-cases/search-products.use-case.js';
import { ImportProductsUseCase } from './application/use-cases/import-products.use-case.js';
import { ManageWarehousesUseCase } from './application/use-cases/manage-warehouses.use-case.js';

@Module({
  imports: [AuthRbacModule],
  controllers: [CatalogController],
  providers: [
    PrismaCatalogRepository,
    {
      provide: CATALOG_REPOSITORY,
      useClass: PrismaCatalogRepository,
    },
    CatalogAuthorizer,
    ManageCategoriesUseCase,
    ManageProductsUseCase,
    ManageBarcodesUseCase,
    SearchProductsUseCase,
    ImportProductsUseCase,
    ManageWarehousesUseCase,
  ],
  exports: [CATALOG_REPOSITORY],
})
export class CatalogModule {}
