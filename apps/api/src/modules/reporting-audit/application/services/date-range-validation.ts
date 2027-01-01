import {
  ReportingInvalidDateError,
  ReportingInvalidDateRangeError,
} from '@reporting-audit/domain/errors/reporting-audit-domain.errors.js';
import { isValidDate } from '@shared/validation/values.js';

export function validateReportingDateRange(from?: Date, to?: Date): void {
  if (!isValidDate(from)) throw new ReportingInvalidDateError('from');
  if (!isValidDate(to)) throw new ReportingInvalidDateError('to');
  if (from && to && from.getTime() > to.getTime()) {
    throw new ReportingInvalidDateRangeError(from, to);
  }
}
