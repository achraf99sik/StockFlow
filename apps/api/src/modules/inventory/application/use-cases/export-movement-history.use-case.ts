import { Inject, Injectable } from '@nestjs/common';
import {
  INVENTORY_REPOSITORY,
  type InventoryRepositoryPort,
} from '@inventory/domain/ports/inventory.repository.port.js';
import {
  InventoryAuthorizer,
  type InventoryActorContext,
} from '@inventory/application/services/inventory-authorizer.js';
import type { ViewMovementHistoryInput } from './view-movement-history.use-case.js';
import { validateMovementDateRange } from '@inventory/application/services/stock-movement-validation.js';

function csv(value: string): string {
  return `"${value.replaceAll('"', '""')}"`;
}

@Injectable()
export class ExportMovementHistoryUseCase {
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
    input: Omit<ViewMovementHistoryInput, 'page' | 'limit'>,
  ): Promise<string> {
    await this.authorizer.requirePermission(context, 'inventory.read');
    validateMovementDateRange(input.from, input.to);
    const page = await this.inventoryRepository.listMovementHistory({
      organizationId: context.organizationId,
      from: input.from,
      to: input.to,
      type: input.type,
      productId: input.productId,
      warehouseId: input.warehouseId,
      page: 1,
      limit: 1000,
    });

    const rows = [
      'movement_id,type,occurred_at,reference,product_id,warehouse_id,delta,balance_after',
    ];
    for (const movement of page.items) {
      for (const entry of movement.entries) {
        rows.push(
          [
            movement.id,
            movement.type,
            movement.occurredAt.toISOString(),
            movement.reference ?? '',
            entry.productId,
            entry.warehouseId,
            entry.delta,
            entry.balanceAfter,
          ]
            .map(csv)
            .join(','),
        );
      }
    }
    return `${rows.join('\n')}\n`;
  }
}
