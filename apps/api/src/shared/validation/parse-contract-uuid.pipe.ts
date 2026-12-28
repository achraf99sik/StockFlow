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
  constructor(private readonly label = 'Identifier') {}

  transform(value: string): string {
    if (!UUIDSchema.safeParse(value).success) {
      throw new BadRequestException([
        `${this.label} must be a valid identifier.`,
      ]);
    }
    return value;
  }
}
