import { Inject, Injectable } from '@nestjs/common';
import {
  SYNC_REPOSITORY,
  type SyncOperationInput,
  type SyncOperationRecord,
  type SyncRepositoryPort,
} from '@sync/domain/ports/sync.repository.port.js';
import {
  SyncAuthorizer,
  type SyncActorContext,
} from '@sync/application/services/sync-authorizer.js';
import {
  SyncDuplicateOperationError,
  SyncValidationError,
} from '@sync/domain/errors/sync-domain.errors.js';
import { isValidDate } from '@shared/validation/values.js';

export interface RecordOfflineOperationsInput {
  deviceId: string;
  deviceName: string;
  platform?: string;
  operations: SyncOperationInput[];
}

@Injectable()
export class RecordOfflineOperationsUseCase {
  constructor(
    @Inject(SYNC_REPOSITORY)
    private readonly syncRepository: Pick<
      SyncRepositoryPort,
      'ensureDevice' | 'recordOperations'
    >,
    private readonly authorizer: SyncAuthorizer,
  ) {}

  async execute(
    context: SyncActorContext,
    input: RecordOfflineOperationsInput,
  ): Promise<SyncOperationRecord[]> {
    await this.authorizer.requirePermission(context, 'sync.write');
    const deviceId = input.deviceId.trim();
    const deviceName = input.deviceName.trim();
    if (!deviceId) {
      throw new SyncValidationError(
        'Device ID is required.',
        { field: 'deviceId' },
        'SYNC_DEVICE_ID_REQUIRED',
      );
    }
    if (!deviceName) {
      throw new SyncValidationError(
        'Device name is required.',
        { field: 'deviceName' },
        'SYNC_DEVICE_NAME_REQUIRED',
      );
    }
    if (input.operations.length === 0) {
      throw new SyncValidationError(
        'At least one offline operation is required.',
        { field: 'operations' },
        'SYNC_OPERATIONS_REQUIRED',
      );
    }

    const operationIds = new Set<string>();
    for (const [index, operation] of input.operations.entries()) {
      const operationId = operation.operationId.trim();
      if (!operationId) {
        throw new SyncValidationError(
          'Every operation requires an operation ID.',
          { index, field: 'operationId' },
          'SYNC_OPERATION_ID_REQUIRED',
        );
      }
      if (operationIds.has(operationId)) {
        throw new SyncDuplicateOperationError(operationId);
      }
      operationIds.add(operationId);
      if (operation.entityType !== 'STOCK_MOVEMENT') {
        throw new SyncValidationError(
          'Only stock movement operations are supported.',
          { index, operationId, field: 'entityType', value: operation.entityType },
          'SYNC_OPERATION_ENTITY_UNSUPPORTED',
        );
      }
      if (!isValidDate(operation.clientCreatedAt)) {
        throw new SyncValidationError(
          'Operation clientCreatedAt must be a valid date.',
          { index, operationId, field: 'clientCreatedAt' },
          'SYNC_CLIENT_DATE_INVALID',
        );
      }
    }

    await this.syncRepository.ensureDevice({
      organizationId: context.organizationId,
      memberId: context.memberId,
      deviceId,
      name: deviceName,
      platform: input.platform?.trim(),
    });

    return this.syncRepository.recordOperations({
      organizationId: context.organizationId,
      deviceId,
      operations: input.operations.map((operation) => ({
        ...operation,
        operationId: operation.operationId.trim(),
      })),
    });
  }
}