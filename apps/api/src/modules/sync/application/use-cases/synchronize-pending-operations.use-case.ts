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
import {
  SyncOperationUnsupportedError,
  SyncPayloadValidationError,
  SyncValidationError,
} from '@sync/domain/errors/sync-domain.errors.js';
import {
  DateTimeSchema,
  UUIDSchema,
} from '@stockflow/contracts';
import { hasAtMostDecimals } from '@shared/validation/values.js';

const ADJUSTMENT_REASONS = new Set([
  'DAMAGED',
  'LOST',
  'FOUND',
  'CORRECTION',
  'OPENING_BALANCE',
  'OTHER',
]);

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
    throw new SyncPayloadValidationError(
      key,
      `Payload field "${key}" is required.`,
      'SYNC_PAYLOAD_FIELD_REQUIRED',
    );
  }
  return value.trim();
}

function requiredUuid(payload: Record<string, unknown>, key: string): string {
  const value = requiredString(payload, key);
  if (!UUIDSchema.safeParse(value).success) {
    throw new SyncPayloadValidationError(
      key,
      `Payload field "${key}" must be a valid identifier.`,
      'SYNC_PAYLOAD_FIELD_INVALID',
    );
  }
  return value;
}

function optionalString(
  payload: Record<string, unknown>,
  key: string,
): string | undefined {
  const value = payload[key];
  if (value === undefined || value === null) return undefined;
  if (typeof value !== 'string') {
    throw new SyncPayloadValidationError(
      key,
      `Payload field "${key}" must be a string.`,
      'SYNC_PAYLOAD_FIELD_INVALID',
    );
  }
  return value.trim() || undefined;
}

function requiredNumber(payload: Record<string, unknown>, key: string): number {
  const value = payload[key];
  if (
    typeof value !== 'number' ||
    !Number.isFinite(value) ||
    !hasAtMostDecimals(value, 3)
  ) {
    throw new SyncPayloadValidationError(
      key,
      `Payload field "${key}" must be a number with at most 3 decimal places.`,
      'SYNC_PAYLOAD_FIELD_INVALID',
    );
  }
  return value;
}

function parseOccurredAt(
  payload: Record<string, unknown>,
): Date | undefined {
  const value = optionalString(payload, 'occurredAt');
  if (!value) return undefined;
  if (!DateTimeSchema.safeParse(value).success) {
    throw new SyncPayloadValidationError(
      'occurredAt',
      'Payload occurredAt is invalid.',
      'SYNC_PAYLOAD_DATE_INVALID',
    );
  }
  return new Date(value);
}

function buildMovementInput(
  context: SyncActorContext,
  operation: SyncOperationRecord,
): PostInventoryMovementInput {
  const payload = operation.payload;
  const type = requiredString(payload, 'type') as StockMovementType;
  const productId = requiredUuid(payload, 'productId');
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
      throw new SyncPayloadValidationError(
        'quantity',
        'Receipt and issue quantity must be greater than zero.',
        'SYNC_PAYLOAD_QUANTITY_INVALID',
      );
    }
    return {
      ...common,
      type,
      entries: [
        {
          productId,
          warehouseId: requiredUuid(payload, 'warehouseId'),
          delta: type === 'RECEIPT' ? quantity.toString() : (-quantity).toString(),
        },
      ],
    };
  }

  if (type === 'TRANSFER') {
    const quantity = requiredNumber(payload, 'quantity');
    if (quantity <= 0) {
      throw new SyncPayloadValidationError(
        'quantity',
        'Transfer quantity must be greater than zero.',
        'SYNC_PAYLOAD_QUANTITY_INVALID',
      );
    }
    const sourceWarehouseId = requiredUuid(payload, 'sourceWarehouseId');
    const destinationWarehouseId = requiredUuid(
      payload,
      'destinationWarehouseId',
    );
    if (sourceWarehouseId === destinationWarehouseId) {
      throw new SyncPayloadValidationError(
        'destinationWarehouseId',
        'Source and destination warehouses must be different.',
        'SYNC_PAYLOAD_TRANSFER_SAME_WAREHOUSE',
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
      throw new SyncPayloadValidationError(
        'quantity',
        'Adjustment quantity cannot be zero.',
        'SYNC_PAYLOAD_QUANTITY_INVALID',
      );
    }
    const rawReasonCode = requiredString(payload, 'reasonCode');
    if (!ADJUSTMENT_REASONS.has(rawReasonCode)) {
      throw new SyncPayloadValidationError(
        'reasonCode',
        'Payload field "reasonCode" is invalid.',
        'SYNC_PAYLOAD_FIELD_INVALID',
      );
    }
    const reasonCode = rawReasonCode as AdjustmentReason;
    return {
      ...common,
      type,
      reasonCode,
      entries: [
        {
          productId,
          warehouseId: requiredUuid(payload, 'warehouseId'),
          delta: quantity.toString(),
        },
      ],
    };
  }

  throw new SyncPayloadValidationError(
    'type',
    'Only receipt, issue, transfer, and adjustment operations are supported.',
    'SYNC_PAYLOAD_TYPE_UNSUPPORTED',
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
        throw new SyncOperationUnsupportedError({
          operationType: operation.operationType,
          entityType: operation.entityType,
        });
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