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
import { SyncValidationError } from '@sync/domain/errors/sync-domain.errors.js';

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
    if (!Number.isSafeInteger(input.afterSequence) || input.afterSequence < 0) {
      throw new SyncValidationError(
        'After sequence must be a non-negative whole number.',
        { field: 'after', afterSequence: input.afterSequence },
        'SYNC_SEQUENCE_INVALID',
      );
    }
    if (
      !Number.isInteger(input.limit) ||
      input.limit < 1 ||
      input.limit > 100
    ) {
      throw new SyncValidationError(
        'Limit must be a whole number between 1 and 100.',
        { field: 'limit', limit: input.limit },
        'SYNC_LIMIT_INVALID',
      );
    }
    return this.syncRepository.pullChanges(
      context.organizationId,
      BigInt(input.afterSequence),
      input.limit,
    );
  }
}
