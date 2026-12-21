import { Inject, Injectable } from '@nestjs/common';
import {
  COUNTING_REPOSITORY,
  type CountingPage,
  type CountingRepositoryPort,
  type CountingSessionRecord,
} from '@counting/domain/ports/counting.repository.port.js';
import {
  CountingAuthorizer,
  type CountingActorContext,
} from '@counting/application/services/counting-authorizer.js';

export interface ViewPreviousCountsInput {
  warehouseId?: string;
  page: number;
  limit: number;
}

@Injectable()
export class ViewPreviousCountsUseCase {
  constructor(
    @Inject(COUNTING_REPOSITORY)
    private readonly countingRepository: Pick<
      CountingRepositoryPort,
      'listPreviousCounts'
    >,
    private readonly authorizer: CountingAuthorizer,
  ) {}

  async execute(
    context: CountingActorContext,
    input: ViewPreviousCountsInput,
  ): Promise<CountingPage<CountingSessionRecord>> {
    await this.authorizer.requirePermission(context, 'counting.read');
    return this.countingRepository.listPreviousCounts({
      organizationId: context.organizationId,
      warehouseId: input.warehouseId,
      page: input.page,
      limit: input.limit,
    });
  }
}