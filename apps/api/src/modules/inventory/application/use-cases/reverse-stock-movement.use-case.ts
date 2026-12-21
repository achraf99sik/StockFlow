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
  InventoryConflictError,
  InventoryNotFoundError,
  InventoryValidationError,
} from '@inventory/domain/errors/inventory-domain.errors.js';

export interface ReverseStockMovementInput {
  movementId: string;
  idempotencyKey: string;
  reason: string;
}

@Injectable()
export class ReverseStockMovementUseCase {
  constructor(
    @Inject(INVENTORY_REPOSITORY)
    private readonly inventoryRepository: Pick<
      InventoryRepositoryPort,
      'findMovementById' | 'postMovement'
    >,
    private readonly authorizer: InventoryAuthorizer,
  ) {}

  async execute(
    context: InventoryActorContext,
    input: ReverseStockMovementInput,
  ): Promise<InventoryMovementRecord> {
    await this.authorizer.requirePermission(context, 'inventory.reverse');
    if (!input.idempotencyKey.trim() || !input.reason.trim()) {
      throw new InventoryValidationError(
        'An idempotency key and reversal reason are required.',
      );
    }

    const original = await this.inventoryRepository.findMovementById(
      context.organizationId,
      input.movementId,
    );
    if (!original) {
      throw new InventoryNotFoundError('Stock movement');
    }
    if (original.reversalOfId !== null || original.reversedById !== null) {
      throw new InventoryConflictError(
        'This stock movement cannot be reversed.',
      );
    }

    return this.inventoryRepository.postMovement({
      organizationId: context.organizationId,
      createdByMemberId: context.memberId,
      type: original.type,
      reasonCode: original.reasonCode ?? undefined,
      reversalOfId: original.id,
      reversalReason: input.reason.trim(),
      reference: original.reference ?? undefined,
      notes: original.notes ?? undefined,
      idempotencyKey: input.idempotencyKey,
      entries: original.entries.map((entry) => ({
        productId: entry.productId,
        warehouseId: entry.warehouseId,
        delta: (-Number(entry.delta)).toString(),
      })),
    });
  }
}