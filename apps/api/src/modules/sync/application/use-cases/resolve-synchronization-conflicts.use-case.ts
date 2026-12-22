import { Inject, Injectable } from '@nestjs/common';
import {
  SYNC_REPOSITORY,
  type SyncOperationRecord,
  type SyncRepositoryPort,
} from '@sync/domain/ports/sync.repository.port.js';
import {
  SyncAuthorizer,
  type SyncActorContext,
} from '@sync/application/services/sync-authorizer.js';

export interface ResolveSynchronizationConflictInput {
  operationId: string;
  resolution: 'REJECTED' | 'RETRY';
}

@Injectable()
export class ResolveSynchronizationConflictsUseCase {
  constructor(
    @Inject(SYNC_REPOSITORY)
    private readonly syncRepository: Pick<
      SyncRepositoryPort,
      'resolveConflict'
    >,
    private readonly authorizer: SyncAuthorizer,
  ) {}

  async execute(
    context: SyncActorContext,
    input: ResolveSynchronizationConflictInput,
  ): Promise<SyncOperationRecord> {
    await this.authorizer.requirePermission(context, 'sync.write');
    return this.syncRepository.resolveConflict(
      context.organizationId,
      input.operationId,
      input.resolution,
    );
  }
}