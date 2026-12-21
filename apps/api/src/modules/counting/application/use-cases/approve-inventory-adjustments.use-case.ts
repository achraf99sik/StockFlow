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
export class ApproveInventoryAdjustmentsUseCase {
  constructor(
    @Inject(COUNTING_REPOSITORY)
    private readonly countingRepository: Pick<
      CountingRepositoryPort,
      'approveCount'
    >,
    private readonly authorizer: CountingAuthorizer,
  ) {}

  async execute(
    context: CountingActorContext,
    sessionId: string,
  ): Promise<CountingSessionRecord> {
    await this.authorizer.requirePermission(context, 'counting.approve');
    return this.countingRepository.approveCount({
      organizationId: context.organizationId,
      sessionId,
      approvedByMemberId: context.memberId,
    });
  }
}