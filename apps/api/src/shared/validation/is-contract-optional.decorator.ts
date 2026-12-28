import { ValidateIf } from 'class-validator';

/**
 * Skips validation only when the value is omitted (`undefined`), matching a
 * contract field declared with `.optional()`. Unlike class-validator's
 * `@IsOptional()`, an explicit `null` is still validated and rejected.
 *
 * For contract fields declared with `.nullable().optional()`, use
 * `@IsOptional()` so both `undefined` and `null` are accepted.
 */
export function IsContractOptional(): PropertyDecorator {
  return ValidateIf((_object, value) => value !== undefined);
}
