import { Inject, Injectable } from '@nestjs/common';
import {
  REPORTING_AUDIT_REPOSITORY,
  type AuditLogRecord,
  type ReportingAuditRepositoryPort,
  type ReportingPage,
} from '@reporting-audit/domain/ports/reporting-audit.repository.port.js';
import {
  ReportingAuthorizer,
  type ReportingActorContext,
} from '@reporting-audit/application/services/reporting-authorizer.js';

export interface ViewAuditHistoryInput {
  memberId?: string;
  action?: string;
  entityType?: string;
  from?: Date;
  to?: Date;
  page: number;
  limit: number;
}

@Injectable()
export class ViewAuditHistoryUseCase {
  constructor(
    @Inject(REPORTING_AUDIT_REPOSITORY)
    private readonly reportingRepository: Pick<
      ReportingAuditRepositoryPort,
      'listAuditHistory'
    >,
    private readonly authorizer: ReportingAuthorizer,
  ) {}

  async execute(
    context: ReportingActorContext,
    input: ViewAuditHistoryInput,
  ): Promise<ReportingPage<AuditLogRecord>> {
    await this.authorizer.requirePermission(context, 'audit.read');
    return this.reportingRepository.listAuditHistory({
      organizationId: context.organizationId,
      memberId: input.memberId,
      action: input.action,
      entityType: input.entityType,
      from: input.from,
      to: input.to,
      page: input.page,
      limit: input.limit,
    });
  }
}