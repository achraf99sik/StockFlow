import { DateTimeSchema } from '@stockflow/contracts';
import { registerDecorator, type ValidationOptions } from 'class-validator';

/**
 * Validates an ISO 8601 date-time with a timezone offset, matching the shared
 * contract's DateTimeSchema instead of class-validator's more lenient
 * IsDateString (which also accepts date-only values and missing offsets).
 */
export function IsContractDateTime(validationOptions?: ValidationOptions) {
  return function (object: object, propertyName: string): void {
    registerDecorator({
      name: 'isContractDateTime',
      target: object.constructor,
      propertyName,
      options: validationOptions,
      validator: {
        validate(value: unknown): boolean {
          return (
            typeof value === 'string' && DateTimeSchema.safeParse(value).success
          );
        },
        defaultMessage(): string {
          return 'Enter a valid date and time.';
        },
      },
    });
  };
}
