import { Inject, Injectable } from '@nestjs/common';
import {
  SYNC_REPOSITORY,
  type SyncRepositoryPort,
} from '@sync/domain/ports/sync.repository.port.js';
import {
  SyncAuthorizer,
  type SyncActorContext,
} from '@sync/application/services/sync-authorizer.js';

export interface RetryFailedOperationsInput {
  deviceId: string;
}

@Injectable()
export class RetryFailedOperationsUseCase {
  constructor(
    @Inject(SYNC_REPOSITORY)
    private readonly syncRepository: Pick<
      SyncRepositoryPort,
      'retryFailed'
    >,
    private readonly authorizer: SyncAuthorizer,
  ) {}

  async execute(
    context: SyncActorContext,
    input: RetryFailedOperationsInput,
  ): Promise<number> {
    await this.authorizer.requirePermission(context, 'sync.write');
    return this.syncRepository.retryFailed(
      context.organizationId,
      input.deviceId,
    );
  }
}