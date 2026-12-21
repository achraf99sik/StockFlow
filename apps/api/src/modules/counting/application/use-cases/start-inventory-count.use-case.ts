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
import { CountingValidationError } from '@counting/domain/errors/counting-domain.errors.js';

export interface StartInventoryCountInput {
  warehouseId: string;
  name: string;
}

@Injectable()
export class StartInventoryCountUseCase {
  constructor(
    @Inject(COUNTING_REPOSITORY)
    private readonly countingRepository: Pick<
      CountingRepositoryPort,
      'startCount'
    >,
    private readonly authorizer: CountingAuthorizer,
  ) {}

  async execute(
    context: CountingActorContext,
    input: StartInventoryCountInput,
  ): Promise<CountingSessionRecord> {
    await this.authorizer.requirePermission(context, 'counting.write');
    if (!input.name.trim()) {
      throw new CountingValidationError('A count name is required.');
    }
    return this.countingRepository.startCount({
      organizationId: context.organizationId,
      warehouseId: input.warehouseId,
      createdByMemberId: context.memberId,
      name: input.name.trim(),
    });
  }
}