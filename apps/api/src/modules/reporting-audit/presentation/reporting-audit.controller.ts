import {
  ViewAuditHistoryQuerySchema,
  ViewDashboardQuerySchema,
  ViewInventoryReportsQuerySchema,
  type ViewAuditHistoryQuery,
  type ViewDashboardQuery,
  type ViewInventoryReportsQuery,
} from '@stockflow/contracts';
import {
  Controller,
  Get,
  Header,
  UnauthorizedException,
  UseGuards,
} from '@nestjs/common';
import { ContractQuery } from '@shared/validation/contract-request.decorators.js';
import { JwtAuthGuard } from '@auth-rbac/infrastructure/auth/jwt-auth.guard.js';
import { CurrentUser } from '@shared/http/current-user.decorator.js';
import type { JwtAuthUser } from '@shared/http/auth-request.types.js';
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
    const result = await this.dashboard.execute(this.requireContext(user), {
      warehouseId: dto.warehouseId,
      from: parseOptionalIsoDate(dto.from),
      to: parseOptionalIsoDate(dto.to),
    });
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
      this.requireContext(user),
      {
        warehouseId: dto.warehouseId,
        from: dto.from ? new Date(dto.from) : undefined,
        to: dto.to ? new Date(dto.to) : undefined,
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
    @ContractQuery(ViewDashboardQuerySchema) dto: ViewDashboardQuery,
  ): Promise<string> {
    return this.exportReports.execute(this.requireContext(user), {
      warehouseId: dto.warehouseId,
      from: parseOptionalIsoDate(dto.from),
      to: parseOptionalIsoDate(dto.to),
      page: 1,
      limit: 1000,
    });
  }

  @Get('audit')
  @UseGuards(JwtAuthGuard)
  async viewAudit(
    @CurrentUser() user: JwtAuthUser,
    @ContractQuery(ViewAuditHistoryQuerySchema)
    dto: ViewAuditHistoryQuery,
  ): Promise<ReportingPageDto<AuditLogDto>> {
    const page = await this.auditHistory.execute(this.requireContext(user), {
      memberId: dto.memberId,
      action: dto.action,
      entityType: dto.entityType,
      from: parseOptionalIsoDate(dto.from),
      to: parseOptionalIsoDate(dto.to),
      page: dto.page ?? 1,
      limit: dto.limit ?? 20,
    });
    return toAuditLogPageDto(page);
  }

  private requireContext(user: JwtAuthUser): {
    organizationId: string;
    memberId: string;
  } {
    if (!user.organizationId || !user.memberId) {
      throw new UnauthorizedException(
        'An active organization context is required',
      );
    }
    return {
      organizationId: user.organizationId,
      memberId: user.memberId,
    };
  }
}
