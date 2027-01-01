import { Injectable, Optional } from '@nestjs/common';
import { Prisma } from '@prisma/types/client.js';
import { PrismaService } from '@prisma/prisma.service.js';
import { CacheService } from '@shared/cache/cache.service.js';
import { CACHE_NAMESPACES } from '@shared/cache/cache.config.js';
import {
  type ApproveCountInput,
  type CancelCountInput,
  type CountingRepositoryPort,
  type CountingSessionRecord,
  type PreviousCountsFilter,
  type RecordCountAttemptInput,
  type StartCountInput,
} from '@counting/domain/ports/counting.repository.port.js';
import {
  CountingConflictError,
  CountingItemNotFoundError,
  CountingNegativeStockError,
  CountingNotFoundError,
  CountingSessionNotFoundError,
  CountingSessionStateConflictError,
} from '@counting/domain/errors/counting-domain.errors.js';
import { PrismaCountingMapper } from './prisma-counting.mapper.js';
import { applyStockBalanceDelta } from '@shared/prisma/stock-balance.js';

const sessionItemsInclude = {
  items: {
    include: {
      attempts: {
        orderBy: { attemptNumber: 'asc' as const },
      },
    },
  },
} satisfies Prisma.InventorySessionInclude;

async function throwSessionStateConflict(
  client: Pick<Prisma.TransactionClient, 'inventorySession'>,
  input: {
    organizationId: string;
    sessionId: string;
    action: 'approve' | 'cancel';
  },
): Promise<never> {
  const existing = await client.inventorySession.findFirst({
    where: { id: input.sessionId, organizationId: input.organizationId },
    select: { status: true },
  });
  if (!existing) {
    throw new CountingSessionNotFoundError(input.sessionId);
  }
  throw new CountingSessionStateConflictError(
    input.sessionId,
    input.action,
    existing.status,
  );
}

@Injectable()
export class PrismaCountingRepository implements CountingRepositoryPort {
  constructor(
    private readonly prisma: PrismaService,
    @Optional() private readonly cache?: CacheService,
  ) {}

  async startCount(input: StartCountInput): Promise<CountingSessionRecord> {
    return this.prisma.$transaction(async (tx) => {
      const warehouse = await tx.warehouse.findFirst({
        where: {
          id: input.warehouseId,
          organizationId: input.organizationId,
          isActive: true,
          deletedAt: null,
        },
        select: { id: true },
      });
      if (!warehouse) {
        throw new CountingNotFoundError('Active warehouse', {
          warehouseId: input.warehouseId,
        });
      }

      const session = await tx.inventorySession.create({
        data: {
          organizationId: input.organizationId,
          warehouseId: input.warehouseId,
          createdByMemberId: input.createdByMemberId,
          name: input.name,
          status: 'IN_PROGRESS',
          startedAt: new Date(),
        },
      });

      const balances = await tx.stockBalance.findMany({
        where: {
          organizationId: input.organizationId,
          warehouseId: input.warehouseId,
          product: {
            isActive: true,
            deletedAt: null,
          },
        },
        select: {
          productId: true,
          quantity: true,
        },
      });

      await tx.inventoryItem.createMany({
        data: balances.map((balance) => ({
          organizationId: input.organizationId,
          sessionId: session.id,
          productId: balance.productId,
          snapshotQuantity: balance.quantity,
        })),
      });

      const fullSession = await tx.inventorySession.findUnique({
        where: {
          id_organizationId: {
            id: session.id,
            organizationId: input.organizationId,
          },
        },
        include: {
          ...sessionItemsInclude,
        },
      });
      if (!fullSession) {
        throw new CountingSessionNotFoundError(session.id);
      }
      return PrismaCountingMapper.toSession(fullSession);
    });
  }

  async findSessionById(
    organizationId: string,
    sessionId: string,
  ): Promise<CountingSessionRecord | null> {
    const row = await this.prisma.inventorySession.findFirst({
      where: {
        id: sessionId,
        organizationId,
      },
      include: {
        ...sessionItemsInclude,
      },
    });
    return row ? PrismaCountingMapper.toSession(row) : null;
  }

  async recordAttempt(input: RecordCountAttemptInput) {
    return this.prisma.$transaction(async (tx) => {
      const item = await tx.inventoryItem.findFirst({
        where: {
          id: input.itemId,
          organizationId: input.organizationId,
          session: {
            id: input.sessionId,
            status: 'IN_PROGRESS',
          },
        },
        select: { id: true },
      });
      if (!item) {
        const session = await tx.inventorySession.findFirst({
          where: { id: input.sessionId, organizationId: input.organizationId },
          select: { status: true },
        });
        if (!session) {
          throw new CountingSessionNotFoundError(input.sessionId);
        }
        if (session.status !== 'IN_PROGRESS') {
          throw new CountingSessionStateConflictError(
            input.sessionId,
            'record',
            session.status,
          );
        }
        throw new CountingItemNotFoundError(input.sessionId, input.itemId);
      }

      const latest = await tx.inventoryCountAttempt.findFirst({
        where: {
          organizationId: input.organizationId,
          inventoryItemId: input.itemId,
        },
        orderBy: { attemptNumber: 'desc' },
        select: { attemptNumber: true },
      });

      await tx.inventoryCountAttempt.updateMany({
        where: {
          organizationId: input.organizationId,
          inventoryItemId: input.itemId,
          isAccepted: true,
        },
        data: { isAccepted: false },
      });

      const attempt = await tx.inventoryCountAttempt.create({
        data: {
          organizationId: input.organizationId,
          inventoryItemId: input.itemId,
          countedByMemberId: input.countedByMemberId,
          attemptNumber: (latest?.attemptNumber ?? 0) + 1,
          countedQuantity: new Prisma.Decimal(input.countedQuantity),
          notes: input.notes,
          isAccepted: true,
        },
      });
      return PrismaCountingMapper.toAttempt(attempt);
    });
  }

  async reviewDifferences(organizationId: string, sessionId: string) {
    const session = await this.prisma.inventorySession.findFirst({
      where: {
        id: sessionId,
        organizationId,
      },
      include: {
        items: {
          include: {
            attempts: {
              where: { isAccepted: true },
              orderBy: { attemptNumber: 'desc' },
              take: 1,
            },
          },
        },
      },
    });
    if (!session) {
      throw new CountingSessionNotFoundError(sessionId);
    }

    return session.items.flatMap((item) => {
      const attempt = item.attempts[0];
      if (!attempt) return [];
      const snapshot = item.snapshotQuantity;
      const counted = attempt.countedQuantity;
      return [
        {
          itemId: item.id,
          productId: item.productId,
          snapshotQuantity: snapshot.toString(),
          countedQuantity: counted.toString(),
          difference: counted.minus(snapshot).toString(),
        },
      ];
    });
  }

  async approveCount(input: ApproveCountInput) {
    const result = await this.prisma.$transaction(async (tx) => {
      const session = await tx.inventorySession.findFirst({
        where: {
          id: input.sessionId,
          organizationId: input.organizationId,
          status: 'IN_PROGRESS',
        },
        include: {
          items: {
            include: {
              attempts: {
                where: { isAccepted: true },
                take: 1,
                orderBy: { attemptNumber: 'desc' },
              },
            },
          },
        },
      });
      if (!session) {
        return await throwSessionStateConflict(tx, {
          organizationId: input.organizationId,
          sessionId: input.sessionId,
          action: 'approve',
        });
      }

      const hasCountedItem = session.items.some(
        (item) => item.attempts.length > 0,
      );
      if (!hasCountedItem) {
        throw new CountingConflictError(
          'At least one item must be counted before approving the count.',
          { sessionId: input.sessionId },
          'COUNTING_NO_COUNTED_ITEMS',
        );
      }

      const differences = session.items.flatMap((item) => {
        const attempt = item.attempts[0];
        if (!attempt) return [];
        const delta = attempt.countedQuantity.minus(item.snapshotQuantity);
        if (delta.isZero()) return [];
        return [
          {
            productId: item.productId,
            warehouseId: session.warehouseId,
            delta,
          },
        ];
      });

      const balanceAfterByDifference = new Map<string, Prisma.Decimal>();
      for (const difference of differences) {
        const balanceAfter = await this.applyCountDelta(
          tx,
          input.organizationId,
          difference.productId,
          difference.warehouseId,
          difference.delta,
        );
        balanceAfterByDifference.set(
          `${difference.productId}:${difference.warehouseId}`,
          balanceAfter,
        );
      }

      if (differences.length > 0) {
        await tx.stockMovement.create({
          data: {
            organizationId: input.organizationId,
            createdByMemberId: input.approvedByMemberId,
            inventorySessionId: session.id,
            type: 'COUNT_ADJUSTMENT',
            reference: `Inventory count ${session.name}`,
            idempotencyKey: `count:${session.id}`,
            entries: {
              create: differences.map((difference) => ({
                productId: difference.productId,
                warehouseId: difference.warehouseId,
                delta: difference.delta,
                balanceAfter:
                  balanceAfterByDifference.get(
                    `${difference.productId}:${difference.warehouseId}`,
                  ) ?? new Prisma.Decimal(0),
              })),
            },
          },
        });
      }

      const updated = await tx.inventorySession.updateMany({
        where: {
          id: input.sessionId,
          organizationId: input.organizationId,
          status: 'IN_PROGRESS',
        },
        data: {
          status: 'COMPLETED',
          completedByMemberId: input.approvedByMemberId,
          approvedByMemberId: input.approvedByMemberId,
          completedAt: new Date(),
          approvedAt: new Date(),
        },
      });
      if (updated.count !== 1) {
        throw new CountingSessionStateConflictError(
          input.sessionId,
          'approve',
          'UNKNOWN',
        );
      }

      const fullSession = await tx.inventorySession.findUnique({
        where: {
          id_organizationId: {
            id: input.sessionId,
            organizationId: input.organizationId,
          },
        },
        include: {
          ...sessionItemsInclude,
        },
      });
      if (!fullSession) {
        throw new CountingSessionNotFoundError(input.sessionId);
      }
      return PrismaCountingMapper.toSession(fullSession);
    });
    await this.invalidateStockCaches(input.organizationId);
    return result;
  }

  async cancelCount(input: CancelCountInput) {
    const updated = await this.prisma.inventorySession.updateMany({
      where: {
        id: input.sessionId,
        organizationId: input.organizationId,
        status: 'IN_PROGRESS',
      },
      data: {
        status: 'CANCELLED',
        cancelReason: input.reason,
        completedByMemberId: input.cancelledByMemberId,
        completedAt: new Date(),
      },
    });
    if (updated.count !== 1) {
      return await throwSessionStateConflict(this.prisma, {
        organizationId: input.organizationId,
        sessionId: input.sessionId,
        action: 'cancel',
      });
    }
    const session = await this.findSessionById(
      input.organizationId,
      input.sessionId,
    );
    if (!session) {
      throw new CountingSessionNotFoundError(input.sessionId);
    }
    return session;
  }

  async listPreviousCounts(filter: PreviousCountsFilter) {
    const where: Prisma.InventorySessionWhereInput = {
      organizationId: filter.organizationId,
      status: { in: ['COMPLETED', 'CANCELLED'] },
    };
    if (filter.warehouseId) where.warehouseId = filter.warehouseId;

    const [rows, total] = await Promise.all([
      this.prisma.inventorySession.findMany({
        where,
        include: {
          ...sessionItemsInclude,
        },
        orderBy: { createdAt: 'desc' },
        skip: (filter.page - 1) * filter.limit,
        take: filter.limit,
      }),
      this.prisma.inventorySession.count({ where }),
    ]);

    return {
      items: rows.map(PrismaCountingMapper.toSession),
      total,
      page: filter.page,
      limit: filter.limit,
    };
  }

  private async invalidateStockCaches(organizationId: string): Promise<void> {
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

  private async applyCountDelta(
    tx: Prisma.TransactionClient,
    organizationId: string,
    productId: string,
    warehouseId: string,
    delta: Prisma.Decimal,
  ): Promise<Prisma.Decimal> {
    return applyStockBalanceDelta({
      tx,
      organizationId,
      productId,
      warehouseId,
      delta,
      balanceNotFoundError: () =>
        new CountingNotFoundError('Stock balance', {
          productId,
          warehouseId,
        }),
      insufficientStockError: ({ requested, available }) =>
        new CountingNegativeStockError({
          productId,
          warehouseId,
          requested,
          available,
        }),
    });
  }
}
