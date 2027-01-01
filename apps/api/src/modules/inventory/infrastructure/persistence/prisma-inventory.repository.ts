import { Injectable, Optional } from '@nestjs/common';
import { Prisma } from '@prisma/types/client.js';
import { PrismaService } from '@prisma/prisma.service.js';
import { CacheService } from '@shared/cache/cache.service.js';
import {
  CACHE_NAMESPACES,
  type CacheNamespace,
  cacheTtl,
} from '@shared/cache/cache.config.js';
import {
  type InventoryRepositoryPort,
  type InventoryMovementRecord,
  type ListMovementHistoryFilter,
  type ListStockBalancesFilter,
  type PostInventoryMovementInput,
} from '@inventory/domain/ports/inventory.repository.port.js';
import {
  InventoryEntryValidationError,
  InventoryIdempotencyConflictError,
  InventoryIdempotencyKeyRequiredError,
  InventoryInsufficientStockError,
  InventoryProductNotFoundError,
  InventoryQuantityError,
  InventoryReversalNotAllowedError,
  InventoryStockBalanceNotFoundError,
  InventoryWarehouseNotFoundError,
} from '@inventory/domain/errors/inventory-domain.errors.js';
import { isValidDecimalString } from '@shared/validation/values.js';
import { applyStockBalanceDelta } from '@shared/prisma/stock-balance.js';
import {
  findStockBalancePage,
  stockBalanceWarehouseSelect,
} from '@shared/prisma/inventory-query.js';
import { PrismaInventoryMapper } from './prisma-inventory.mapper.js';

interface InventoryEntryPayload {
  productId: string;
  warehouseId: string;
  delta: string;
}

@Injectable()
export class PrismaInventoryRepository implements InventoryRepositoryPort {
  constructor(
    private readonly prisma: PrismaService,
    @Optional() private readonly cache?: CacheService,
  ) {}

  async postMovement(
    input: PostInventoryMovementInput,
  ): Promise<InventoryMovementRecord> {
    this.validateInput(input);
    try {
      const movement = await this.prisma.$transaction(async (tx) => {
        const existing = await this.findMovementInTransaction(
          tx,
          input.organizationId,
          input.idempotencyKey,
        );
        if (existing) {
          const mapped = PrismaInventoryMapper.toMovement(existing);
          this.assertSameMovement(mapped, input);
          return mapped;
        }

        await this.validateEntries(tx, input);

        const balanceAfterByEntry = new Map<string, Prisma.Decimal>();
        for (const entry of input.entries) {
          const key = `${entry.productId}:${entry.warehouseId}`;
          const balanceAfter = await this.applyBalance(
            tx,
            input.organizationId,
            entry.productId,
            entry.warehouseId,
            entry.delta,
          );
          balanceAfterByEntry.set(key, balanceAfter);
        }

        const movement = await tx.stockMovement.create({
          data: {
            organizationId: input.organizationId,
            createdByMemberId: input.createdByMemberId,
            type: input.type,
            reasonCode: input.reasonCode,
            reversalOfId: input.reversalOfId,
            reversalReason: input.reversalReason,
            reference: input.reference,
            notes: input.notes,
            idempotencyKey: input.idempotencyKey,
            occurredAt: input.occurredAt ?? new Date(),
            entries: {
              create: input.entries.map((entry) => ({
                productId: entry.productId,
                warehouseId: entry.warehouseId,
                delta: new Prisma.Decimal(entry.delta),
                balanceAfter:
                  balanceAfterByEntry.get(
                    `${entry.productId}:${entry.warehouseId}`,
                  ) ?? new Prisma.Decimal(0),
              })),
            },
          },
          include: {
            entries: true,
            reversedBy: { select: { id: true } },
          },
        });

        return PrismaInventoryMapper.toMovement(movement);
      });
      await this.invalidateInventoryCaches(input.organizationId);
      return movement;
    } catch (error) {
      const e = error as { code?: string; meta?: { target?: unknown } };
      if (e.code === 'P2002') {
        if (
          input.reversalOfId &&
          JSON.stringify(e.meta?.target ?? '')
            .toLowerCase()
            .includes('reversalofid')
        ) {
          throw new InventoryReversalNotAllowedError(
            input.reversalOfId,
            'already_reversed',
          );
        }
        const existing = await this.findMovementByIdempotencyKey(
          input.organizationId,
          input.idempotencyKey,
        );
        if (existing) {
          this.assertSameMovement(existing, input);
          return existing;
        }
      }
      throw error;
    }
  }

  async findMovementById(
    organizationId: string,
    movementId: string,
  ): Promise<InventoryMovementRecord | null> {
    const row = await this.prisma.stockMovement.findFirst({
      where: {
        id: movementId,
        organizationId,
      },
      include: {
        entries: true,
        reversedBy: { select: { id: true } },
      },
    });
    return row ? PrismaInventoryMapper.toMovement(row) : null;
  }

  async findMovementByIdempotencyKey(
    organizationId: string,
    idempotencyKey: string,
  ): Promise<InventoryMovementRecord | null> {
    const row = await this.prisma.stockMovement.findUnique({
      where: {
        organizationId_idempotencyKey: {
          organizationId,
          idempotencyKey,
        },
      },
      include: {
        entries: true,
        reversedBy: { select: { id: true } },
      },
    });
    return row ? PrismaInventoryMapper.toMovement(row) : null;
  }

  async listStockBalances(filter: ListStockBalancesFilter) {
    const key = `inventory:${filter.organizationId}:balances:${JSON.stringify({
      productId: filter.productId ?? null,
      warehouseId: filter.warehouseId ?? null,
      page: filter.page,
      limit: filter.limit,
    })}`;
    return this.cachedRead(
      filter.organizationId,
      key,
      CACHE_NAMESPACES.INVENTORY,
      cacheTtl.inventory(),
      async () => {
        const where: Prisma.StockBalanceWhereInput = {
          organizationId: filter.organizationId,
          product: {
            isActive: true,
            deletedAt: null,
          },
        };
        if (filter.productId) where.productId = filter.productId;
        if (filter.warehouseId) where.warehouseId = filter.warehouseId;

        return findStockBalancePage(this.prisma, {
          where,
          include: {
            product: {
              select: {
                sku: true,
                name: true,
                unit: true,
                reorderLevel: true,
              },
            },
            warehouse: {
              select: stockBalanceWarehouseSelect,
            },
          },
          page: filter.page,
          limit: filter.limit,
          map: PrismaInventoryMapper.toBalance,
        });
      },
    );
  }

  async listMovementHistory(filter: ListMovementHistoryFilter) {
    const key = `inventory:${filter.organizationId}:movements:${JSON.stringify({
      from: filter.from?.toISOString() ?? null,
      to: filter.to?.toISOString() ?? null,
      type: filter.type ?? null,
      productId: filter.productId ?? null,
      warehouseId: filter.warehouseId ?? null,
      page: filter.page,
      limit: filter.limit,
    })}`;
    return this.cachedRead(
      filter.organizationId,
      key,
      CACHE_NAMESPACES.INVENTORY,
      cacheTtl.inventory(),
      async () => {
        const where: Prisma.StockMovementWhereInput = {
          organizationId: filter.organizationId,
        };
        if (filter.from || filter.to) {
          where.occurredAt = {};
          if (filter.from) where.occurredAt.gte = filter.from;
          if (filter.to) where.occurredAt.lte = filter.to;
        }
        if (filter.type) where.type = filter.type;
        if (filter.productId || filter.warehouseId) {
          where.entries = {
            some: {
              ...(filter.productId ? { productId: filter.productId } : {}),
              ...(filter.warehouseId
                ? { warehouseId: filter.warehouseId }
                : {}),
            },
          };
        }

        const [rows, total] = await Promise.all([
          this.prisma.stockMovement.findMany({
            where,
            include: {
              entries: true,
              reversedBy: { select: { id: true } },
            },
            orderBy: { occurredAt: 'desc' },
            skip: (filter.page - 1) * filter.limit,
            take: filter.limit,
          }),
          this.prisma.stockMovement.count({ where }),
        ]);

        return {
          items: rows.map(PrismaInventoryMapper.toMovement),
          total,
          page: filter.page,
          limit: filter.limit,
        };
      },
    );
  }

  async listLowStock(organizationId: string) {
    return this.cachedRead(
      organizationId,
      `inventory:${organizationId}:low-stock`,
      CACHE_NAMESPACES.INVENTORY,
      cacheTtl.inventory(),
      async () => {
        const rows = await this.prisma.stockBalance.findMany({
          where: {
            organizationId,
            product: {
              isActive: true,
              deletedAt: null,
              reorderLevel: { not: null },
            },
          },
          include: {
            product: {
              select: {
                sku: true,
                name: true,
                unit: true,
                reorderLevel: true,
              },
            },
            warehouse: {
              select: {
                code: true,
                name: true,
              },
            },
          },
          orderBy: [
            { warehouse: { name: 'asc' } },
            { product: { name: 'asc' } },
          ],
        });

        return rows
          .filter((row) =>
            row.product.reorderLevel
              ? row.quantity.lessThan(row.product.reorderLevel)
              : false,
          )
          .map(PrismaInventoryMapper.toBalance);
      },
    );
  }

  private async cachedRead<T>(
    organizationId: string,
    key: string,
    namespace: CacheNamespace,
    ttlSeconds: number,
    loader: () => Promise<T>,
  ): Promise<T> {
    if (!this.cache) return loader();
    return this.cache.getOrSet({
      key,
      ttlSeconds,
      scope: { namespace, organizationId },
      loader,
    });
  }

  private async invalidateInventoryCaches(
    organizationId: string,
  ): Promise<void> {
    if (!this.cache) return;
    await Promise.all([
      this.cache.invalidateScope(CACHE_NAMESPACES.INVENTORY, organizationId),
      this.cache.invalidateScope(
        CACHE_NAMESPACES.WAREHOUSE_STOCK,
        organizationId,
      ),
      this.cache.invalidateScope(CACHE_NAMESPACES.REPORTING, organizationId),
    ]);
  }

  private async findMovementInTransaction(
    tx: Prisma.TransactionClient,
    organizationId: string,
    idempotencyKey: string,
  ) {
    return tx.stockMovement.findUnique({
      where: {
        organizationId_idempotencyKey: {
          organizationId,
          idempotencyKey,
        },
      },
      include: {
        entries: true,
        reversedBy: { select: { id: true } },
      },
    });
  }

  private assertSameMovement(
    existing: InventoryMovementRecord,
    input: PostInventoryMovementInput,
  ): void {
    const existingEntries = existing.entries
      .map((entry) => ({
        productId: entry.productId,
        warehouseId: entry.warehouseId,
        delta: entry.delta.toString(),
      }))
      .sort(this.compareEntries);
    const inputEntries = input.entries
      .map((entry) => ({ ...entry }))
      .sort(this.compareEntries);

    const same =
      existing.createdByMemberId === input.createdByMemberId &&
      existing.type === input.type &&
      existing.reasonCode === (input.reasonCode ?? null) &&
      existing.reversalOfId === (input.reversalOfId ?? null) &&
      existing.reversalReason === (input.reversalReason ?? null) &&
      existing.reference === (input.reference ?? null) &&
      existing.notes === (input.notes ?? null) &&
      (input.occurredAt === undefined ||
        existing.occurredAt.getTime() === input.occurredAt.getTime()) &&
      existingEntries.length === inputEntries.length &&
      existingEntries.every(
        (entry, index) =>
          entry.productId === inputEntries[index].productId &&
          entry.warehouseId === inputEntries[index].warehouseId &&
          entry.delta === inputEntries[index].delta,
      );

    if (!same) {
      throw new InventoryIdempotencyConflictError(input.idempotencyKey);
    }
  }

  private compareEntries(
    a: InventoryEntryPayload,
    b: InventoryEntryPayload,
  ): number {
    return (
      `${a.productId}:${a.warehouseId}`.localeCompare(
        `${b.productId}:${b.warehouseId}`,
      ) || a.delta.localeCompare(b.delta)
    );
  }

  private async validateEntries(
    tx: Prisma.TransactionClient,
    input: PostInventoryMovementInput,
  ): Promise<void> {
    for (const entry of input.entries) {
      const [product, warehouse] = await Promise.all([
        tx.product.findFirst({
          where: {
            id: entry.productId,
            organizationId: input.organizationId,
            isActive: true,
            deletedAt: null,
          },
          select: { id: true },
        }),
        tx.warehouse.findFirst({
          where: {
            id: entry.warehouseId,
            organizationId: input.organizationId,
            isActive: true,
            deletedAt: null,
          },
          select: { id: true },
        }),
      ]);
      if (!product) {
        throw new InventoryProductNotFoundError(entry.productId);
      }
      if (!warehouse) {
        throw new InventoryWarehouseNotFoundError(entry.warehouseId);
      }
    }
  }

  private validateInput(input: PostInventoryMovementInput): void {
    if (input.entries.length === 0) {
      throw new InventoryEntryValidationError(
        'INVENTORY_ENTRIES_REQUIRED',
        'A stock movement requires at least one ledger entry.',
      );
    }
    const seen = new Set<string>();
    for (const entry of input.entries) {
      const delta = entry.delta.trim();
      if (!isValidDecimalString(delta, 3)) {
        throw new InventoryEntryValidationError(
          'INVENTORY_INVALID_DELTA',
          'Stock movement quantity must be a finite number with at most 3 decimal places.',
          { productId: entry.productId, warehouseId: entry.warehouseId },
        );
      }
      if (Number(delta) === 0) {
        throw new InventoryEntryValidationError(
          'INVENTORY_INVALID_DELTA',
          'Stock movement quantity cannot be zero.',
          { productId: entry.productId, warehouseId: entry.warehouseId },
        );
      }
      const key = `${entry.productId}:${entry.warehouseId}`;
      if (seen.has(key)) {
        throw new InventoryEntryValidationError(
          'INVENTORY_DUPLICATE_ENTRY',
          'A stock movement cannot contain duplicate product and warehouse entries.',
          { productId: entry.productId, warehouseId: entry.warehouseId },
        );
      }
      seen.add(key);
    }
    if (!input.idempotencyKey.trim()) {
      throw new InventoryIdempotencyKeyRequiredError();
    }
  }

  private async applyBalance(
    tx: Prisma.TransactionClient,
    organizationId: string,
    productId: string,
    warehouseId: string,
    delta: string,
  ): Promise<Prisma.Decimal> {
    const change = new Prisma.Decimal(delta);
    if (change.isZero()) {
      throw new InventoryQuantityError(
        'INVENTORY_QUANTITY_ZERO',
        'Stock movement quantity cannot be zero.',
        { productId, warehouseId },
      );
    }
    return applyStockBalanceDelta({
      tx,
      organizationId,
      productId,
      warehouseId,
      delta: change,
      balanceNotFoundError: () =>
        new InventoryStockBalanceNotFoundError({ productId, warehouseId }),
      insufficientStockError: ({ requested, available }) =>
        new InventoryInsufficientStockError({
          productId,
          warehouseId,
          requested,
          available,
        }),
    });
  }
}
