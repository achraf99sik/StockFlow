import {
  BadRequestException,
  Injectable,
  type PipeTransform,
} from '@nestjs/common';
import type { InferSchema, ZodSchema } from '@stockflow/contracts';

/**
 * Validates and transforms request data with a shared contract schema.
 * This keeps HTTP validation and its user-facing messages in one place.
 */
@Injectable()
export class ContractValidationPipe<
  T extends ZodSchema,
> implements PipeTransform<unknown, InferSchema<T>> {
  constructor(private readonly schema: T) {}

  transform(value: unknown): InferSchema<T> {
    const result = this.schema.safeParse(value);
    if (result.success) {
      return result.data;
    }

    const messages = [
      ...new Set(result.error.issues.map((issue) => issue.message)),
    ];
    throw new BadRequestException(messages);
  }
}
