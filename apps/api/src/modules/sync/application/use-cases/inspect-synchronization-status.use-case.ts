import { Inject, Injectable } from '@nestjs/common';
import {
  SYNC_REPOSITORY,
  type SyncRepositoryPort,
  type SyncStatusSummary,
} from '@sync/domain/ports/sync.repository.port.js';
import {
  SyncAuthorizer,
  type SyncActorContext,
} from '@sync/application/services/sync-authorizer.js';

export interface InspectSynchronizationStatusInput {
  deviceId: string;
}

@Injectable()
export class InspectSynchronizationStatusUseCase {
  constructor(
    @Inject(SYNC_REPOSITORY)
    private readonly syncRepository: Pick<
      SyncRepositoryPort,
      'getStatus'
    >,
    private readonly authorizer: SyncAuthorizer,
  ) {}

  async execute(
    context: SyncActorContext,
    input: InspectSynchronizationStatusInput,
  ): Promise<SyncStatusSummary> {
    await this.authorizer.requirePermission(context, 'sync.read');
    return this.syncRepository.getStatus(
      context.organizationId,
      input.deviceId,
    );
  }
}