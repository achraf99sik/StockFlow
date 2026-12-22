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
import { SyncValidationError } from '@sync/domain/errors/sync-domain.errors.js';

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
    if (!input.deviceId.trim() || !input.deviceName.trim()) {
      throw new SyncValidationError(
        'Device ID and name are required.',
      );
    }
    if (input.operations.length === 0) {
      throw new SyncValidationError(
        'At least one offline operation is required.',
      );
    }

    const operationIds = new Set<string>();
    for (const operation of input.operations) {
      if (!operation.operationId.trim()) {
        throw new SyncValidationError(
          'Every operation requires an operation ID.',
        );
      }
      if (operationIds.has(operation.operationId)) {
        throw new SyncValidationError(
          'Duplicate operation IDs are not allowed in a single request.',
        );
      }
      operationIds.add(operation.operationId);
      if (operation.entityType !== 'STOCK_MOVEMENT') {
        throw new SyncValidationError(
          'Only stock movement operations are supported.',
        );
      }
    }

    await this.syncRepository.ensureDevice({
      organizationId: context.organizationId,
      memberId: context.memberId,
      deviceId: input.deviceId,
      name: input.deviceName,
      platform: input.platform,
    });

    return this.syncRepository.recordOperations({
      organizationId: context.organizationId,
      deviceId: input.deviceId,
      operations: input.operations,
    });
  }
}