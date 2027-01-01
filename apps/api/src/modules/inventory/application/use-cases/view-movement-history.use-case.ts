import { Inject, Injectable } from '@nestjs/common';
import type { StockMovementType } from '@prisma/types/enums.js';
import {
  INVENTORY_REPOSITORY,
  type InventoryMovementRecord,
  type InventoryPage,
  type InventoryRepositoryPort,
} from '@inventory/domain/ports/inventory.repository.port.js';
import {
  InventoryAuthorizer,
  type InventoryActorContext,
} from '@inventory/application/services/inventory-authorizer.js';
import { validateMovementDateRange } from '@inventory/application/services/stock-movement-validation.js';

export interface ViewMovementHistoryInput {
  from?: Date;
  to?: Date;
  type?: StockMovementType;
  productId?: string;
  warehouseId?: string;
  page: number;
  limit: number;
}

@Injectable()
export class ViewMovementHistoryUseCase {
  constructor(
    @Inject(INVENTORY_REPOSITORY)
    private readonly inventoryRepository: Pick<
      InventoryRepositoryPort,
      'listMovementHistory'
    >,
    private readonly authorizer: InventoryAuthorizer,
  ) {}

  async execute(
    context: InventoryActorContext,
    input: ViewMovementHistoryInput,
  ): Promise<InventoryPage<InventoryMovementRecord>> {
    await this.authorizer.requirePermission(context, 'inventory.read');
    validateMovementDateRange(input.from, input.to);
    return this.inventoryRepository.listMovementHistory({
      organizationId: context.organizationId,
      from: input.from,
      to: input.to,
      type: input.type,
      productId: input.productId,
      warehouseId: input.warehouseId,
      page: input.page,
      limit: input.limit,
    });
  }
}