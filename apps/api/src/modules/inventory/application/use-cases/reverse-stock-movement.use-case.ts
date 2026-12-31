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
  InventoryMovementNotFoundError,
  InventoryReversalNotAllowedError,
  InventoryReversalReasonRequiredError,
} from '@inventory/domain/errors/inventory-domain.errors.js';
import { validateMovementIdempotencyKey } from '@inventory/application/services/stock-movement-validation.js';
import { negateDecimalString } from '@shared/validation/values.js';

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
    validateMovementIdempotencyKey(input.idempotencyKey);
    if (!input.reason.trim()) {
      throw new InventoryReversalReasonRequiredError();
    }

    const original = await this.inventoryRepository.findMovementById(
      context.organizationId,
      input.movementId,
    );
    if (!original) {
      throw new InventoryMovementNotFoundError(input.movementId);
    }
    if (original.reversalOfId !== null) {
      throw new InventoryReversalNotAllowedError(
        input.movementId,
        'reversal_movement',
      );
    }
    if (original.reversedById !== null) {
      throw new InventoryReversalNotAllowedError(
        input.movementId,
        'already_reversed',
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
        delta: negateDecimalString(entry.delta),
      })),
    });
  }
}