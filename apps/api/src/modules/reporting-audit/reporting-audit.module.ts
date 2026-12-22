import { Module } from '@nestjs/common';
import { AuthRbacModule } from '@auth-rbac/auth-rbac.module.js';
import {
  REPORTING_AUDIT_REPOSITORY,
} from './domain/ports/reporting-audit.repository.port.js';
import { PrismaReportingAuditRepository } from './infrastructure/persistence/prisma-reporting-audit.repository.js';
import { ReportingAuditController } from './presentation/reporting-audit.controller.js';
import { ReportingAuthorizer } from './application/services/reporting-authorizer.js';
import { ViewDashboardUseCase } from './application/use-cases/view-dashboard.use-case.js';
import { ViewInventoryReportsUseCase } from './application/use-cases/view-inventory-reports.use-case.js';
import { ExportReportsUseCase } from './application/use-cases/export-reports.use-case.js';
import { ViewAuditHistoryUseCase } from './application/use-cases/view-audit-history.use-case.js';

@Module({
  imports: [AuthRbacModule],
  controllers: [ReportingAuditController],
  providers: [
    PrismaReportingAuditRepository,
    {
      provide: REPORTING_AUDIT_REPOSITORY,
      useClass: PrismaReportingAuditRepository,
    },
    ReportingAuthorizer,
    ViewDashboardUseCase,
    ViewInventoryReportsUseCase,
    ExportReportsUseCase,
    ViewAuditHistoryUseCase,
  ],
})
export class ReportingAuditModule {}