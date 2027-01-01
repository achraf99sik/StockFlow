import {
  ExportInventoryReportQuerySchema,
  ViewAuditHistoryQuerySchema,
  ViewDashboardQuerySchema,
  ViewInventoryReportsQuerySchema,
  type ExportInventoryReportQuery,
  type ViewAuditHistoryQuery,
  type ViewDashboardQuery,
  type ViewInventoryReportsQuery,
} from '@stockflow/contracts';
import { Controller, Get, Header, UseGuards } from '@nestjs/common';
import { ContractQuery } from '@shared/validation/contract-request.decorators.js';
import { JwtAuthGuard } from '@auth-rbac/infrastructure/auth/jwt-auth.guard.js';
import { CurrentUser } from '@shared/http/current-user.decorator.js';
import type { JwtAuthUser } from '@shared/http/auth-request.types.js';
import { requireOrganizationContext } from '@shared/http/organization-context.js';
import { parseOptionalIsoDate } from '@shared/http/iso-date.js';
import { ViewDashboardUseCase } from '@reporting-audit/application/use-cases/view-dashboard.use-case.js';
import { ViewInventoryReportsUseCase } from '@reporting-audit/application/use-cases/view-inventory-reports.use-case.js';
import { ExportReportsUseCase } from '@reporting-audit/application/use-cases/export-reports.use-case.js';
import { ViewAuditHistoryUseCase } from '@reporting-audit/application/use-cases/view-audit-history.use-case.js';
import type {
  AuditLogDto,
  DashboardSummaryDto,
  InventoryReportDto,
  ReportingPageDto,
} from './dtos/reporting-response.dto.js';
import {
  toAuditLogPageDto,
  toDashboardSummaryDto,
  toInventoryReportPageDto,
} from './mappers/reporting-response.mapper.js';

@Controller('reporting')
export class ReportingAuditController {
  constructor(
    private readonly dashboard: ViewDashboardUseCase,
    private readonly inventoryReports: ViewInventoryReportsUseCase,
    private readonly exportReports: ExportReportsUseCase,
    private readonly auditHistory: ViewAuditHistoryUseCase,
  ) {}

  @Get('dashboard')
  @UseGuards(JwtAuthGuard)
  async viewDashboard(
    @CurrentUser() user: JwtAuthUser,
    @ContractQuery(ViewDashboardQuerySchema) dto: ViewDashboardQuery,
  ): Promise<DashboardSummaryDto> {
    const result = await this.dashboard.execute(
      requireOrganizationContext(user),
      {
        warehouseId: dto.warehouseId,
        from: parseOptionalIsoDate(dto.from),
        to: parseOptionalIsoDate(dto.to),
      },
    );
    return toDashboardSummaryDto(result);
  }

  @Get('inventory')
  @UseGuards(JwtAuthGuard)
  async viewInventory(
    @CurrentUser() user: JwtAuthUser,
    @ContractQuery(ViewInventoryReportsQuerySchema)
    dto: ViewInventoryReportsQuery,
  ): Promise<ReportingPageDto<InventoryReportDto>> {
    const page = await this.inventoryReports.execute(
      requireOrganizationContext(user),
      {
        warehouseId: dto.warehouseId,
        from: parseOptionalIsoDate(dto.from),
        to: parseOptionalIsoDate(dto.to),
        page: dto.page ?? 1,
        limit: dto.limit ?? 20,
      },
    );
    return toInventoryReportPageDto(page);
  }

  @Get('inventory/export')
  @UseGuards(JwtAuthGuard)
  @Header('Content-Type', 'text/csv')
  async exportInventory(
    @CurrentUser() user: JwtAuthUser,
    @ContractQuery(ExportInventoryReportQuerySchema)
    dto: ExportInventoryReportQuery,
  ): Promise<string> {
    return this.exportReports.execute(requireOrganizationContext(user), {
      warehouseId: dto.warehouseId,
      from: parseOptionalIsoDate(dto.from),
      to: parseOptionalIsoDate(dto.to),
    });
  }

  @Get('audit')
  @UseGuards(JwtAuthGuard)
  async viewAudit(
    @CurrentUser() user: JwtAuthUser,
    @ContractQuery(ViewAuditHistoryQuerySchema)
    dto: ViewAuditHistoryQuery,
  ): Promise<ReportingPageDto<AuditLogDto>> {
    const page = await this.auditHistory.execute(
      requireOrganizationContext(user),
      {
        memberId: dto.memberId,
        memberName: dto.memberName,
        action: dto.action,
        entityType: dto.entityType,
        from: parseOptionalIsoDate(dto.from),
        to: parseOptionalIsoDate(dto.to),
        page: dto.page ?? 1,
        limit: dto.limit ?? 20,
      },
    );
    return toAuditLogPageDto(page);
  }
}
