import {
  BadRequestException,
  Injectable,
  type PipeTransform,
} from '@nestjs/common';
import { UUIDSchema } from '@stockflow/contracts';

/**
 * Validates route parameters against the shared contract's UUID schema and
 * reports failures with a user-facing message instead of a generic UUID error.
 */
@Injectable()
export class ParseContractUuidPipe implements PipeTransform<string, string> {
  constructor(
    private readonly label = 'Identifier',
    private readonly paramName?: string,
  ) {}

  transform(value: string): string {
    if (!UUIDSchema.safeParse(value).success) {
      const message = `${this.label} must be a valid identifier.`;
      throw new BadRequestException({
        message: [message],
        details: {
          issues: [
            {
              path: this.paramName ? [this.paramName] : [],
              code: 'invalid_format',
              message,
            },
          ],
        },
      });
    }
    return value;
  }
}
