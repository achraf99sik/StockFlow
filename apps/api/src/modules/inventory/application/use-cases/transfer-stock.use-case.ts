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
import { InventoryValidationError } from '@inventory/domain/errors/inventory-domain.errors.js';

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
    if (!Number.isFinite(input.quantity) || input.quantity <= 0) {
      throw new InventoryValidationError(
        'Transfer quantity must be greater than zero.',
      );
    }
    if (input.sourceWarehouseId === input.destinationWarehouseId) {
      throw new InventoryValidationError(
        'Source and destination warehouses must be different.',
      );
    }
    if (!input.idempotencyKey.trim()) {
      throw new InventoryValidationError('An idempotency key is required.');
    }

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