import { Inject, Injectable } from '@nestjs/common';
import {
  INVENTORY_REPOSITORY,
  type InventoryPage,
  type InventoryRepositoryPort,
  type InventoryStockBalanceRecord,
} from '@inventory/domain/ports/inventory.repository.port.js';
import {
  InventoryAuthorizer,
  type InventoryActorContext,
} from '@inventory/application/services/inventory-authorizer.js';

export interface ViewStockBalancesInput {
  productId?: string;
  warehouseId?: string;
  page: number;
  limit: number;
}

@Injectable()
export class ViewStockBalancesUseCase {
  constructor(
    @Inject(INVENTORY_REPOSITORY)
    private readonly inventoryRepository: Pick<
      InventoryRepositoryPort,
      'listStockBalances' | 'listLowStock'
    >,
    private readonly authorizer: InventoryAuthorizer,
  ) {}

  async execute(
    context: InventoryActorContext,
    input: ViewStockBalancesInput,
  ): Promise<InventoryPage<InventoryStockBalanceRecord>> {
    await this.authorizer.requirePermission(context, 'inventory.read');
    return this.inventoryRepository.listStockBalances({
      organizationId: context.organizationId,
      productId: input.productId,
      warehouseId: input.warehouseId,
      page: input.page,
      limit: input.limit,
    });
  }

  async lowStock(
    context: InventoryActorContext,
  ): Promise<InventoryStockBalanceRecord[]> {
    await this.authorizer.requirePermission(context, 'inventory.read');
    return this.inventoryRepository.listLowStock(context.organizationId);
  }
}