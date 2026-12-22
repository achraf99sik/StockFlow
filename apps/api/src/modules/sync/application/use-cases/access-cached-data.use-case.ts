import { Inject, Injectable } from '@nestjs/common';
import {
  CATALOG_REPOSITORY,
  type CatalogProductRecord,
  type CatalogRepositoryPort,
  type CatalogWarehouseRecord,
} from '@catalog/domain/ports/catalog.repository.port.js';
import {
  INVENTORY_REPOSITORY,
  type InventoryRepositoryPort,
  type InventoryStockBalanceRecord,
} from '@inventory/domain/ports/inventory.repository.port.js';
import {
  SyncAuthorizer,
  type SyncActorContext,
} from '@sync/application/services/sync-authorizer.js';

export interface AccessCachedDataResult {
  products: CatalogProductRecord[];
  warehouses: CatalogWarehouseRecord[];
  stockBalances: InventoryStockBalanceRecord[];
}

@Injectable()
export class AccessCachedDataUseCase {
  constructor(
    @Inject(CATALOG_REPOSITORY)
    private readonly catalogRepository: Pick<
      CatalogRepositoryPort,
      'listProducts' | 'listWarehouses'
    >,
    @Inject(INVENTORY_REPOSITORY)
    private readonly inventoryRepository: Pick<
      InventoryRepositoryPort,
      'listStockBalances'
    >,
    private readonly authorizer: SyncAuthorizer,
  ) {}

  async execute(
    context: SyncActorContext,
  ): Promise<AccessCachedDataResult> {
    await this.authorizer.requirePermission(context, 'sync.read');

    const [products, warehouses, balances] = await Promise.all([
      this.catalogRepository.listProducts({
        organizationId: context.organizationId,
        availability: 'ACTIVE',
        page: 1,
        limit: 100,
      }),
      this.catalogRepository.listWarehouses(context.organizationId),
      this.inventoryRepository.listStockBalances({
        organizationId: context.organizationId,
        page: 1,
        limit: 100,
      }),
    ]);

    return {
      products: products.items,
      warehouses,
      stockBalances: balances.items,
    };
  }
}