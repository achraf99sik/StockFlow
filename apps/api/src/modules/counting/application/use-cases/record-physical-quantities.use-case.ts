import { Inject, Injectable } from '@nestjs/common';
import {
  COUNTING_REPOSITORY,
  type CountingAttemptRecord,
  type CountingRepositoryPort,
} from '@counting/domain/ports/counting.repository.port.js';
import {
  CountingAuthorizer,
  type CountingActorContext,
} from '@counting/application/services/counting-authorizer.js';
import { CountingQuantityInvalidError } from '@counting/domain/errors/counting-domain.errors.js';
import { hasAtMostDecimals } from '@shared/validation/values.js';

export interface RecordPhysicalQuantitiesInput {
  sessionId: string;
  itemId: string;
  countedQuantity: number;
  notes?: string;
}

@Injectable()
export class RecordPhysicalQuantitiesUseCase {
  constructor(
    @Inject(COUNTING_REPOSITORY)
    private readonly countingRepository: Pick<
      CountingRepositoryPort,
      'recordAttempt'
    >,
    private readonly authorizer: CountingAuthorizer,
  ) {}

  async execute(
    context: CountingActorContext,
    input: RecordPhysicalQuantitiesInput,
  ): Promise<CountingAttemptRecord> {
    await this.authorizer.requirePermission(context, 'counting.write');
    if (
      !Number.isFinite(input.countedQuantity) ||
      input.countedQuantity < 0 ||
      !hasAtMostDecimals(input.countedQuantity, 3)
    ) {
      throw new CountingQuantityInvalidError(input.countedQuantity);
    }

    return this.countingRepository.recordAttempt({
      organizationId: context.organizationId,
      sessionId: input.sessionId,
      itemId: input.itemId,
      countedByMemberId: context.memberId,
      countedQuantity: input.countedQuantity.toString(),
      notes: input.notes?.trim(),
    });
  }
}