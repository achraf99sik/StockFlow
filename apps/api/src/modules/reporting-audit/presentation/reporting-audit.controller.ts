import {
  Controller,
  Get,
  Header,
  Query,
  UnauthorizedException,
  UseGuards,
} from '@nestjs/common';
import { JwtAuthGuard } from '@auth-rbac/infrastructure/auth/jwt-auth.guard.js';
import { CurrentUser } from '@shared/http/current-user.decorator.js';
import type { JwtAuthUser } from '@shared/http/auth-request.types.js';
import { ViewDashboardUseCase } from '@reporting-audit/application/use-cases/view-dashboard.use-case.js';
import { ViewInventoryReportsUseCase } from '@reporting-audit/application/use-cases/view-inventory-reports.use-case.js';
import { ExportReportsUseCase } from '@reporting-audit/application/use-cases/export-reports.use-case.js';
import { ViewAuditHistoryUseCase } from '@reporting-audit/application/use-cases/view-audit-history.use-case.js';
import { ViewDashboardDto } from './dtos/view-dashboard.dto.js';
import { ViewInventoryReportsDto } from './dtos/view-inventory-reports.dto.js';
import { ExportReportsDto } from './dtos/export-reports.dto.js';
import { ViewAuditHistoryDto } from './dtos/view-audit-history.dto.js';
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
    @Query() dto: ViewDashboardDto,
  ): Promise<DashboardSummaryDto> {
    const result = await this.dashboard.execute(this.requireContext(user), {
      warehouseId: dto.warehouseId,
      from: dto.from ? new Date(dto.from) : undefined,
      to: dto.to ? new Date(dto.to) : undefined,
    });
    return toDashboardSummaryDto(result);
  }

  @Get('inventory')
  @UseGuards(JwtAuthGuard)
  async viewInventory(
    @CurrentUser() user: JwtAuthUser,
    @Query() dto: ViewInventoryReportsDto,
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
    @Query() dto: ExportReportsDto,
  ): Promise<string> {
    return this.exportReports.execute(this.requireContext(user), {
      warehouseId: dto.warehouseId,
      from: dto.from ? new Date(dto.from) : undefined,
      to: dto.to ? new Date(dto.to) : undefined,
      page: 1,
      limit: 1000,
    });
  }

  @Get('audit')
  @UseGuards(JwtAuthGuard)
  async viewAudit(
    @CurrentUser() user: JwtAuthUser,
    @Query() dto: ViewAuditHistoryDto,
  ): Promise<ReportingPageDto<AuditLogDto>> {
    const page = await this.auditHistory.execute(this.requireContext(user), {
      memberId: dto.memberId,
      action: dto.action,
      entityType: dto.entityType,
      from: dto.from ? new Date(dto.from) : undefined,
      to: dto.to ? new Date(dto.to) : undefined,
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