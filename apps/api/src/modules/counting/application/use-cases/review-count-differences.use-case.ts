import { Inject, Injectable } from '@nestjs/common';
import {
  COUNTING_REPOSITORY,
  type CountingDifferenceRecord,
  type CountingRepositoryPort,
} from '@counting/domain/ports/counting.repository.port.js';
import {
  CountingAuthorizer,
  type CountingActorContext,
} from '@counting/application/services/counting-authorizer.js';

@Injectable()
export class ReviewCountDifferencesUseCase {
  constructor(
    @Inject(COUNTING_REPOSITORY)
    private readonly countingRepository: Pick<
      CountingRepositoryPort,
      'reviewDifferences'
    >,
    private readonly authorizer: CountingAuthorizer,
  ) {}

  async execute(
    context: CountingActorContext,
    sessionId: string,
  ): Promise<CountingDifferenceRecord[]> {
    await this.authorizer.requirePermission(context, 'counting.read');
    return this.countingRepository.reviewDifferences(
      context.organizationId,
      sessionId,
    );
  }
}