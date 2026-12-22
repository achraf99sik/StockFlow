import { randomUUID } from 'node:crypto';
import { Inject, Injectable } from '@nestjs/common';
import type {
  AdjustmentReason,
  StockMovementType,
} from '@prisma/types/enums.js';
import {
  INVENTORY_REPOSITORY,
  type InventoryRepositoryPort,
  type PostInventoryMovementInput,
} from '@inventory/domain/ports/inventory.repository.port.js';
import {
  SYNC_REPOSITORY,
  type SyncOperationRecord,
  type SyncRepositoryPort,
} from '@sync/domain/ports/sync.repository.port.js';
import {
  SyncAuthorizer,
  type SyncActorContext,
} from '@sync/application/services/sync-authorizer.js';
import {
  InventoryConflictError,
  InventoryNotFoundError,
  InventoryValidationError,
} from '@inventory/domain/errors/inventory-domain.errors.js';
import { SyncValidationError } from '@sync/domain/errors/sync-domain.errors.js';

export interface SynchronizePendingOperationsInput {
  deviceId: string;
}

export interface SynchronizePendingOperationsResult {
  deviceId: string;
  results: Array<{
    operationId: string;
    status: 'ACCEPTED' | 'REJECTED' | 'CONFLICT' | 'RETRY';
    message?: string;
    serverEntityId?: string;
  }>;
}

function requiredString(payload: Record<string, unknown>, key: string): string {
  const value = payload[key];
  if (typeof value !== 'string' || !value.trim()) {
    throw new SyncValidationError(`Payload field "${key}" is required.`);
  }
  return value.trim();
}

function optionalString(
  payload: Record<string, unknown>,
  key: string,
): string | undefined {
  const value = payload[key];
  if (value === undefined || value === null) return undefined;
  if (typeof value !== 'string') {
    throw new SyncValidationError(`Payload field "${key}" must be a string.`);
  }
  return value.trim() || undefined;
}

function requiredNumber(payload: Record<string, unknown>, key: string): number {
  const value = payload[key];
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    throw new SyncValidationError(`Payload field "${key}" must be a number.`);
  }
  return value;
}

function parseOccurredAt(
  payload: Record<string, unknown>,
): Date | undefined {
  const value = optionalString(payload, 'occurredAt');
  if (!value) return undefined;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    throw new SyncValidationError('Payload occurredAt is invalid.');
  }
  return date;
}

function buildMovementInput(
  context: SyncActorContext,
  operation: SyncOperationRecord,
): PostInventoryMovementInput {
  const payload = operation.payload;
  const type = requiredString(payload, 'type') as StockMovementType;
  const productId = requiredString(payload, 'productId');
  const idempotencyKey = requiredString(payload, 'idempotencyKey');
  const reference = optionalString(payload, 'reference');
  const notes = optionalString(payload, 'notes');
  const occurredAt = parseOccurredAt(payload);
  const common = {
    organizationId: context.organizationId,
    createdByMemberId: context.memberId,
    idempotencyKey,
    reference,
    notes,
    occurredAt,
  };

  if (type === 'RECEIPT' || type === 'ISSUE') {
    const quantity = requiredNumber(payload, 'quantity');
    if (quantity <= 0) {
      throw new SyncValidationError(
        'Receipt and issue quantity must be greater than zero.',
      );
    }
    return {
      ...common,
      type,
      entries: [
        {
          productId,
          warehouseId: requiredString(payload, 'warehouseId'),
          delta: type === 'RECEIPT' ? quantity.toString() : (-quantity).toString(),
        },
      ],
    };
  }

  if (type === 'TRANSFER') {
    const quantity = requiredNumber(payload, 'quantity');
    if (quantity <= 0) {
      throw new SyncValidationError(
        'Transfer quantity must be greater than zero.',
      );
    }
    const sourceWarehouseId = requiredString(payload, 'sourceWarehouseId');
    const destinationWarehouseId = requiredString(
      payload,
      'destinationWarehouseId',
    );
    if (sourceWarehouseId === destinationWarehouseId) {
      throw new SyncValidationError(
        'Source and destination warehouses must be different.',
      );
    }
    return {
      ...common,
      type,
      entries: [
        {
          productId,
          warehouseId: sourceWarehouseId,
          delta: (-quantity).toString(),
        },
        {
          productId,
          warehouseId: destinationWarehouseId,
          delta: quantity.toString(),
        },
      ],
    };
  }

  if (type === 'ADJUSTMENT') {
    const quantity = requiredNumber(payload, 'quantity');
    if (quantity === 0) {
      throw new SyncValidationError('Adjustment quantity cannot be zero.');
    }
    const reasonCode = requiredString(payload, 'reasonCode') as AdjustmentReason;
    return {
      ...common,
      type,
      reasonCode,
      entries: [
        {
          productId,
          warehouseId: requiredString(payload, 'warehouseId'),
          delta: quantity.toString(),
        },
      ],
    };
  }

  throw new SyncValidationError(
    'Only receipt, issue, transfer, and adjustment operations are supported.',
  );
}

@Injectable()
export class SynchronizePendingOperationsUseCase {
  constructor(
    @Inject(SYNC_REPOSITORY)
    private readonly syncRepository: Pick<
      SyncRepositoryPort,
      | 'claimNextOperation'
      | 'markOperationAccepted'
      | 'markOperationRejected'
      | 'markOperationConflict'
      | 'markOperationRetry'
      | 'updateDeviceLastSync'
      | 'appendChange'
    >,
    @Inject(INVENTORY_REPOSITORY)
    private readonly inventoryRepository: Pick<
      InventoryRepositoryPort,
      'postMovement'
    >,
    private readonly authorizer: SyncAuthorizer,
  ) {}

  async execute(
    context: SyncActorContext,
    input: SynchronizePendingOperationsInput,
  ): Promise<SynchronizePendingOperationsResult> {
    await this.authorizer.requirePermission(context, 'sync.write');
    const workerId = randomUUID();
    const results: SynchronizePendingOperationsResult['results'] = [];

    while (true) {
      const operation = await this.syncRepository.claimNextOperation(
        context.organizationId,
        input.deviceId,
        workerId,
      );
      if (!operation) break;

      const result = await this.processOperation(context, operation);
      results.push(result);
    }

    await this.syncRepository.updateDeviceLastSync(
      context.organizationId,
      input.deviceId,
    );
    return {
      deviceId: input.deviceId,
      results,
    };
  }

  private async processOperation(
    context: SyncActorContext,
    operation: SyncOperationRecord,
  ): Promise<SynchronizePendingOperationsResult['results'][number]> {
    try {
      if (
        operation.operationType !== 'CREATE' ||
        operation.entityType !== 'STOCK_MOVEMENT'
      ) {
        throw new SyncValidationError(
          'Only create stock movement operations are supported.',
        );
      }

      const movement = await this.inventoryRepository.postMovement(
        buildMovementInput(context, operation),
      );
      await this.syncRepository.appendChange(
        context.organizationId,
        'STOCK_MOVEMENT',
        movement.id,
        'UPSERT',
        {
          movementId: movement.id,
          type: movement.type,
          entries: movement.entries,
        },
        operation.operationId,
      );
      await this.syncRepository.markOperationAccepted(
        context.organizationId,
        operation.operationId,
        {
          serverEntityId: movement.id,
          status: 'ACCEPTED',
        },
      );
      return {
        operationId: operation.operationId,
        status: 'ACCEPTED',
        serverEntityId: movement.id,
      };
    } catch (error) {
      if (error instanceof InventoryConflictError) {
        await this.syncRepository.markOperationConflict(
          context.organizationId,
          operation.operationId,
          error.message,
        );
        return {
          operationId: operation.operationId,
          status: 'CONFLICT',
          message: error.message,
        };
      }
      if (error instanceof InventoryValidationError) {
        await this.syncRepository.markOperationConflict(
          context.organizationId,
          operation.operationId,
          error.message,
        );
        return {
          operationId: operation.operationId,
          status: 'CONFLICT',
          message: error.message,
        };
      }
      if (error instanceof InventoryNotFoundError) {
        await this.syncRepository.markOperationRejected(
          context.organizationId,
          operation.operationId,
          error.message,
        );
        return {
          operationId: operation.operationId,
          status: 'REJECTED',
          message: error.message,
        };
      }
      if (error instanceof SyncValidationError) {
        await this.syncRepository.markOperationRejected(
          context.organizationId,
          operation.operationId,
          error.message,
        );
        return {
          operationId: operation.operationId,
          status: 'REJECTED',
          message: error.message,
        };
      }

      const message =
        error instanceof Error ? error.message : 'Synchronization failed.';
      await this.syncRepository.markOperationRetry(
        context.organizationId,
        operation.operationId,
        message,
      );
      return {
        operationId: operation.operationId,
        status: 'RETRY',
        message,
      };
    }
  }
}