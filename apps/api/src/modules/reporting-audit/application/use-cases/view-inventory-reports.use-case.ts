import { Inject, Injectable } from '@nestjs/common';
import {
  REPORTING_AUDIT_REPOSITORY,
  type InventoryReportRecord,
  type ReportingAuditRepositoryPort,
  type ReportingPage,
} from '@reporting-audit/domain/ports/reporting-audit.repository.port.js';
import {
  ReportingAuthorizer,
  type ReportingActorContext,
} from '@reporting-audit/application/services/reporting-authorizer.js';
import { validateReportingDateRange } from '@reporting-audit/application/services/date-range-validation.js';

export interface ViewInventoryReportsInput {
  warehouseId?: string;
  from?: Date;
  to?: Date;
  page: number;
  limit: number;
}

@Injectable()
export class ViewInventoryReportsUseCase {
  constructor(
    @Inject(REPORTING_AUDIT_REPOSITORY)
    private readonly reportingRepository: Pick<
      ReportingAuditRepositoryPort,
      'listInventoryReport'
    >,
    private readonly authorizer: ReportingAuthorizer,
  ) {}

  async execute(
    context: ReportingActorContext,
    input: ViewInventoryReportsInput,
  ): Promise<ReportingPage<InventoryReportRecord>> {
    await this.authorizer.requirePermission(context, 'reports.read');
    validateReportingDateRange(input.from, input.to);
    return this.reportingRepository.listInventoryReport({
      organizationId: context.organizationId,
      warehouseId: input.warehouseId,
      from: input.from,
      to: input.to,
      page: input.page,
      limit: input.limit,
    });
  }

}