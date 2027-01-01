import { Injectable, Optional } from '@nestjs/common';
import { Prisma } from '@prisma/types/client.js';
import { PrismaService } from '@prisma/prisma.service.js';
import { CacheService } from '@shared/cache/cache.service.js';
import { CACHE_NAMESPACES, cacheTtl } from '@shared/cache/cache.config.js';
import {
  type AuditHistoryFilter,
  type DashboardFilter,
  type InventoryReportFilter,
  type ReportingAuditRepositoryPort,
} from '@reporting-audit/domain/ports/reporting-audit.repository.port.js';
import {
  findStockBalancePage,
  stockBalanceWarehouseSelect,
} from '@shared/prisma/inventory-query.js';
import { PrismaReportingAuditMapper } from './prisma-reporting-audit.mapper.js';

@Injectable()
export class PrismaReportingAuditRepository implements ReportingAuditRepositoryPort {
  constructor(
    private readonly prisma: PrismaService,
    @Optional() private readonly cache?: CacheService,
  ) {}

  async getDashboard(filter: DashboardFilter) {
    const key = `reporting:${filter.organizationId}:dashboard:${JSON.stringify({
      warehouseId: filter.warehouseId ?? null,
      from: filter.from?.toISOString() ?? null,
      to: filter.to?.toISOString() ?? null,
    })}`;
    return this.cachedRead(
      filter.organizationId,
      key,
      cacheTtl.reporting(),
      async () => {
        const stockWhere: Prisma.StockBalanceWhereInput = {
          organizationId: filter.organizationId,
          product: {
            isActive: true,
            deletedAt: null,
          },
        };
        if (filter.warehouseId) {
          stockWhere.warehouseId = filter.warehouseId;
        }

        const movementWhere: Prisma.StockMovementWhereInput = {
          organizationId: filter.organizationId,
        };
        if (filter.from || filter.to) {
          movementWhere.occurredAt = {};
          if (filter.from) movementWhere.occurredAt.gte = filter.from;
          if (filter.to) movementWhere.occurredAt.lte = filter.to;
        }
        if (filter.warehouseId) {
          movementWhere.entries = {
            some: { warehouseId: filter.warehouseId },
          };
        }

        const [
          totalProducts,
          activeProducts,
          totalWarehouses,
          activeWarehouses,
          stockAggregate,
          stockValueRows,
          lowStockRows,
          recentMovements,
          stockDistributionRows,
        ] = await Promise.all([
          this.prisma.product.count({
            where: { organizationId: filter.organizationId },
          }),
          this.prisma.product.count({
            where: {
              organizationId: filter.organizationId,
              isActive: true,
              deletedAt: null,
            },
          }),
          this.prisma.warehouse.count({
            where: { organizationId: filter.organizationId },
          }),
          this.prisma.warehouse.count({
            where: {
              organizationId: filter.organizationId,
              isActive: true,
              deletedAt: null,
            },
          }),
          this.prisma.stockBalance.aggregate({
            where: stockWhere,
            _sum: { quantity: true },
          }),
          this.prisma.stockBalance.findMany({
            where: stockWhere,
            include: {
              product: {
                select: {
                  unitCost: true,
                },
              },
            },
          }),
          this.prisma.stockBalance.findMany({
            where: {
              ...stockWhere,
              product: {
                isActive: true,
                deletedAt: null,
                reorderLevel: { not: null },
              },
            },
            include: {
              product: {
                select: { reorderLevel: true },
              },
            },
          }),
          this.prisma.stockMovement.findMany({
            where: movementWhere,
            include: {
              createdBy: {
                include: {
                  user: {
                    select: {
                      firstName: true,
                      lastName: true,
                    },
                  },
                },
              },
              entries: {
                select: { id: true },
              },
            },
            orderBy: { occurredAt: 'desc' },
            take: 10,
          }),
          this.prisma.stockBalance.groupBy({
            by: ['warehouseId'],
            where: stockWhere,
            _sum: { quantity: true },
          }),
        ]);

        const warehouseIds = stockDistributionRows.map(
          (row) => row.warehouseId,
        );
        const warehouses = await this.prisma.warehouse.findMany({
          where: {
            organizationId: filter.organizationId,
            id: { in: warehouseIds },
          },
          select: {
            id: true,
            code: true,
            name: true,
          },
        });
        const warehouseById = new Map(
          warehouses.map((warehouse) => [warehouse.id, warehouse]),
        );

        const lowStockCount = lowStockRows.filter(
          (row) =>
            row.product.reorderLevel !== null &&
            row.quantity.lessThan(row.product.reorderLevel),
        ).length;

        return PrismaReportingAuditMapper.toDashboard({
          totalProducts,
          activeProducts,
          totalWarehouses,
          activeWarehouses,
          totalStockQuantity:
            stockAggregate._sum.quantity ?? new Prisma.Decimal(0),
          inventoryValue: stockValueRows.reduce(
            (sum, row) =>
              sum.plus(
                row.quantity.mul(row.product.unitCost ?? new Prisma.Decimal(0)),
              ),
            new Prisma.Decimal(0),
          ),
          lowStockCount,
          recentMovements,
          stockDistribution: stockDistributionRows.map((row) => ({
            warehouseId: row.warehouseId,
            warehouse: warehouseById.get(row.warehouseId) ?? {
              code: 'UNKNOWN',
              name: 'Unknown warehouse',
            },
            quantity: row._sum.quantity ?? new Prisma.Decimal(0),
          })),
        });
      },
    );
  }

  async listInventoryReport(filter: InventoryReportFilter) {
    const key = `reporting:${filter.organizationId}:inventory:${JSON.stringify({
      warehouseId: filter.warehouseId ?? null,
      from: filter.from?.toISOString() ?? null,
      to: filter.to?.toISOString() ?? null,
      page: filter.page,
      limit: filter.limit,
    })}`;
    return this.cachedRead(
      filter.organizationId,
      key,
      cacheTtl.reporting(),
      async () => {
        const where: Prisma.StockBalanceWhereInput = {
          organizationId: filter.organizationId,
          product: {
            isActive: true,
            deletedAt: null,
          },
        };
        if (filter.warehouseId) {
          where.warehouseId = filter.warehouseId;
        }
        if (filter.from || filter.to) {
          where.updatedAt = {};
          if (filter.from) where.updatedAt.gte = filter.from;
          if (filter.to) where.updatedAt.lte = filter.to;
        }

        return findStockBalancePage(this.prisma, {
          where,
          include: {
            product: {
              select: {
                sku: true,
                name: true,
                reorderLevel: true,
                unitCost: true,
              },
            },
            warehouse: {
              select: stockBalanceWarehouseSelect,
            },
          },
          page: filter.page,
          limit: filter.limit,
          map: PrismaReportingAuditMapper.toInventoryReport,
        });
      },
    );
  }

  async listAuditHistory(filter: AuditHistoryFilter) {
    const where: Prisma.AuditLogWhereInput = {
      organizationId: filter.organizationId,
    };
    if (filter.memberId) where.memberId = filter.memberId;
    if (filter.memberName) {
      const terms = filter.memberName.trim().split(/\s+/).filter(Boolean);
      if (terms.length > 0) {
        where.member = {
          user: {
            AND: terms.map((term) => ({
              OR: [
                { firstName: { contains: term, mode: 'insensitive' } },
                { lastName: { contains: term, mode: 'insensitive' } },
                { email: { contains: term, mode: 'insensitive' } },
              ],
            })),
          },
        };
      }
    }
    if (filter.action)
      where.action = { contains: filter.action, mode: 'insensitive' };
    if (filter.entityType) {
      where.entityType = {
        contains: filter.entityType,
        mode: 'insensitive',
      };
    }
    if (filter.from || filter.to) {
      where.createdAt = {};
      if (filter.from) where.createdAt.gte = filter.from;
      if (filter.to) where.createdAt.lte = filter.to;
    }

    const [rows, total] = await Promise.all([
      this.prisma.auditLog.findMany({
        where,
        include: {
          member: {
            include: {
              user: {
                select: {
                  firstName: true,
                  lastName: true,
                },
              },
            },
          },
        },
        orderBy: { createdAt: 'desc' },
        skip: (filter.page - 1) * filter.limit,
        take: filter.limit,
      }),
      this.prisma.auditLog.count({ where }),
    ]);

    return {
      items: rows.map(PrismaReportingAuditMapper.toAuditLog),
      total,
      page: filter.page,
      limit: filter.limit,
    };
  }

  private async cachedRead<T>(
    organizationId: string,
    key: string,
    ttlSeconds: number,
    loader: () => Promise<T>,
  ): Promise<T> {
    if (!this.cache) return loader();
    return this.cache.getOrSet({
      key,
      ttlSeconds,
      scope: {
        namespace: CACHE_NAMESPACES.REPORTING,
        organizationId,
      },
      loader,
    });
  }
}
