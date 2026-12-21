import { Inject, Injectable } from '@nestjs/common';
import {
  COUNTING_REPOSITORY,
  type CountingRepositoryPort,
  type CountingSessionRecord,
} from '@counting/domain/ports/counting.repository.port.js';
import {
  CountingAuthorizer,
  type CountingActorContext,
} from '@counting/application/services/counting-authorizer.js';

@Injectable()
export class CancelInventoryCountUseCase {
  constructor(
    @Inject(COUNTING_REPOSITORY)
    private readonly countingRepository: Pick<
      CountingRepositoryPort,
      'cancelCount'
    >,
    private readonly authorizer: CountingAuthorizer,
  ) {}

  async execute(
    context: CountingActorContext,
    sessionId: string,
    reason?: string,
  ): Promise<CountingSessionRecord> {
    await this.authorizer.requirePermission(context, 'counting.write');
    return this.countingRepository.cancelCount({
      organizationId: context.organizationId,
      sessionId,
      cancelledByMemberId: context.memberId,
      reason: reason?.trim(),
    });
  }
}
