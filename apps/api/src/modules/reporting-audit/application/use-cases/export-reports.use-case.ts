import { Inject, Injectable } from '@nestjs/common';
import {
  REPORTING_AUDIT_REPOSITORY,
  type ReportingAuditRepositoryPort,
} from '@reporting-audit/domain/ports/reporting-audit.repository.port.js';
import {
  ReportingAuthorizer,
  type ReportingActorContext,
} from '@reporting-audit/application/services/reporting-authorizer.js';
import { validateReportingDateRange } from '@reporting-audit/application/services/date-range-validation.js';
import type { ViewInventoryReportsInput } from './view-inventory-reports.use-case.js';

function csv(value: string): string {
  return `"${value.replaceAll('"', '""')}"`;
}

@Injectable()
export class ExportReportsUseCase {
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
    input: Omit<ViewInventoryReportsInput, 'page' | 'limit'>,
  ): Promise<string> {
    await this.authorizer.requirePermission(context, 'reports.export');
    validateReportingDateRange(input.from, input.to);
    const page = await this.reportingRepository.listInventoryReport({
      organizationId: context.organizationId,
      warehouseId: input.warehouseId,
      from: input.from,
      to: input.to,
      page: 1,
      limit: 1000,
    });

    const rows = [
      'product_sku,product_name,warehouse_code,warehouse_name,quantity,inventory_value,reorder_level,is_low_stock,updated_at',
    ];
    for (const item of page.items) {
      rows.push(
        [
          item.productSku,
          item.productName,
          item.warehouseCode,
          item.warehouseName,
          item.quantity,
          item.inventoryValue,
          item.reorderLevel ?? '',
          item.isLowStock ? 'true' : 'false',
          item.updatedAt.toISOString(),
        ]
          .map(csv)
          .join(','),
      );
    }
    return `${rows.join('\n')}\n`;
  }

}