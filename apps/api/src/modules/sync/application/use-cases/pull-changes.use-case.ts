import { Inject, Injectable } from '@nestjs/common';
import {
  SYNC_REPOSITORY,
  type SyncChangeRecord,
  type SyncRepositoryPort,
} from '@sync/domain/ports/sync.repository.port.js';
import {
  SyncAuthorizer,
  type SyncActorContext,
} from '@sync/application/services/sync-authorizer.js';

export interface PullChangesInput {
  afterSequence: number;
  limit: number;
}

export interface PullChangesResult {
  changes: SyncChangeRecord[];
  nextSequence: bigint;
}

@Injectable()
export class PullChangesUseCase {
  constructor(
    @Inject(SYNC_REPOSITORY)
    private readonly syncRepository: Pick<
      SyncRepositoryPort,
      'pullChanges'
    >,
    private readonly authorizer: SyncAuthorizer,
  ) {}

  async execute(
    context: SyncActorContext,
    input: PullChangesInput,
  ): Promise<PullChangesResult> {
    await this.authorizer.requirePermission(context, 'sync.read');
    return this.syncRepository.pullChanges(
      context.organizationId,
      BigInt(input.afterSequence),
      input.limit,
    );
  }
}
