import { Inject, Injectable } from '@nestjs/common';
import {
  REPORTING_AUDIT_REPOSITORY,
  type DashboardSummaryRecord,
  type ReportingAuditRepositoryPort,
} from '@reporting-audit/domain/ports/reporting-audit.repository.port.js';
import {
  ReportingAuthorizer,
  type ReportingActorContext,
} from '@reporting-audit/application/services/reporting-authorizer.js';
import { validateReportingDateRange } from '@reporting-audit/application/services/date-range-validation.js';

export interface ViewDashboardInput {
  warehouseId?: string;
  from?: Date;
  to?: Date;
}

@Injectable()
export class ViewDashboardUseCase {
  constructor(
    @Inject(REPORTING_AUDIT_REPOSITORY)
    private readonly reportingRepository: Pick<
      ReportingAuditRepositoryPort,
      'getDashboard'
    >,
    private readonly authorizer: ReportingAuthorizer,
  ) {}

  async execute(
    context: ReportingActorContext,
    input: ViewDashboardInput,
  ): Promise<DashboardSummaryRecord> {
    await this.authorizer.requirePermission(context, 'reports.read');
    validateReportingDateRange(input.from, input.to);
    return this.reportingRepository.getDashboard({
      organizationId: context.organizationId,
      warehouseId: input.warehouseId,
      from: input.from,
      to: input.to,
    });
  }

}