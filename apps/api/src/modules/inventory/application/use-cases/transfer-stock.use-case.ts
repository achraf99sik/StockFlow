import { Inject, Injectable } from '@nestjs/common';
import {
  INVENTORY_REPOSITORY,
  type InventoryMovementRecord,
  type InventoryRepositoryPort,
} from '@inventory/domain/ports/inventory.repository.port.js';
import {
  InventoryAuthorizer,
  type InventoryActorContext,
} from '@inventory/application/services/inventory-authorizer.js';
import {
  InventorySameWarehouseTransferError,
} from '@inventory/domain/errors/inventory-domain.errors.js';
import {
  validateMovementMetadata,
  validatePositiveQuantity,
} from '@inventory/application/services/stock-movement-validation.js';

export interface TransferStockInput {
  productId: string;
  sourceWarehouseId: string;
  destinationWarehouseId: string;
  quantity: number;
  idempotencyKey: string;
  reference?: string;
  notes?: string;
  occurredAt?: Date;
}

@Injectable()
export class TransferStockUseCase {
  constructor(
    @Inject(INVENTORY_REPOSITORY)
    private readonly inventoryRepository: Pick<
      InventoryRepositoryPort,
      'postMovement'
    >,
    private readonly authorizer: InventoryAuthorizer,
  ) {}

  async execute(
    context: InventoryActorContext,
    input: TransferStockInput,
  ): Promise<InventoryMovementRecord> {
    await this.authorizer.requirePermission(context, 'inventory.write');
    validatePositiveQuantity(input.quantity, 'Transfer');
    if (input.sourceWarehouseId === input.destinationWarehouseId) {
      throw new InventorySameWarehouseTransferError(input.sourceWarehouseId);
    }
    validateMovementMetadata(input);

    return this.inventoryRepository.postMovement({
      organizationId: context.organizationId,
      createdByMemberId: context.memberId,
      type: 'TRANSFER',
      reference: input.reference,
      notes: input.notes,
      idempotencyKey: input.idempotencyKey,
      occurredAt: input.occurredAt,
      entries: [
        {
          productId: input.productId,
          warehouseId: input.sourceWarehouseId,
          delta: (-input.quantity).toString(),
        },
        {
          productId: input.productId,
          warehouseId: input.destinationWarehouseId,
          delta: input.quantity.toString(),
        },
      ],
    });
  }
}