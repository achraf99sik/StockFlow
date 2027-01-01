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
  validateMovementMetadata,
  validatePositiveQuantity,
} from '@inventory/application/services/stock-movement-validation.js';

export interface RecordStockReceiptInput {
  productId: string;
  warehouseId: string;
  quantity: number;
  idempotencyKey: string;
  reference?: string;
  notes?: string;
  occurredAt?: Date;
}

@Injectable()
export class RecordStockReceiptUseCase {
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
    input: RecordStockReceiptInput,
  ): Promise<InventoryMovementRecord> {
    await this.authorizer.requirePermission(context, 'inventory.write');
    this.validate(input);

    return this.inventoryRepository.postMovement({
      organizationId: context.organizationId,
      createdByMemberId: context.memberId,
      type: 'RECEIPT',
      reference: input.reference,
      notes: input.notes,
      idempotencyKey: input.idempotencyKey,
      occurredAt: input.occurredAt,
      entries: [
        {
          productId: input.productId,
          warehouseId: input.warehouseId,
          delta: input.quantity.toString(),
        },
      ],
    });
  }


  private validate(input: RecordStockReceiptInput): void {
    validatePositiveQuantity(input.quantity, 'Receipt');
    validateMovementMetadata(input);
  }
}