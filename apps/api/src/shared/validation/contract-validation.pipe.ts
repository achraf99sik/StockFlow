import {
  BadRequestException,
  Injectable,
  type PipeTransform,
} from '@nestjs/common';
import type { InferSchema, ZodSchema } from '@stockflow/contracts';

export interface ContractValidationIssue {
  path: Array<string | number>;
  code: string;
  message: string;
}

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

    const issues: ContractValidationIssue[] = result.error.issues.map(
      (issue) => ({
        path: issue.path.map((segment) =>
          typeof segment === 'symbol' ? segment.toString() : segment,
        ),
        code: issue.code,
        message: issue.message,
      }),
    );
    const messages = [...new Set(issues.map((issue) => issue.message))];
    throw new BadRequestException({
      message: messages,
      details: { issues },
    });
  }
}
