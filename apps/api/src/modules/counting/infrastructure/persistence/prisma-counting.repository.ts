import { Injectable } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { Prisma } from '@prisma/types/client.js';
import { PrismaService } from '@prisma/prisma.service.js';
import {
  COUNTING_REPOSITORY,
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
  CountingNotFoundError,
  CountingValidationError,
} from '@counting/domain/errors/counting-domain.errors.js';
import { PrismaCountingMapper } from './prisma-counting.mapper.js';

@Injectable()
export class PrismaCountingRepository implements CountingRepositoryPort {
  constructor(private readonly prisma: PrismaService) {}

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
        throw new CountingNotFoundError('Active warehouse');
      }

      const session = await tx.inventorySession.create({
        data: {
          id: randomUUID(),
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
          id: randomUUID(),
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
          items: {
            include: {
              attempts: {
                orderBy: { attemptNumber: 'asc' },
              },
            },
          },
        },
      });
      if (!fullSession) {
        throw new CountingNotFoundError('Inventory session');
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
        items: {
          include: {
            attempts: {
              orderBy: { attemptNumber: 'asc' },
            },
          },
        },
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
        throw new CountingNotFoundError('Active count item');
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
          id: randomUUID(),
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
      throw new CountingNotFoundError('Inventory session');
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
    return this.prisma.$transaction(async (tx) => {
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
        throw new CountingNotFoundError('Active inventory session');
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
            id: randomUUID(),
            organizationId: input.organizationId,
            createdByMemberId: input.approvedByMemberId,
            inventorySessionId: session.id,
            type: 'COUNT_ADJUSTMENT',
            reference: `Inventory count ${session.name}`,
            idempotencyKey: `count:${session.id}`,
            entries: {
              create: differences.map((difference) => ({
                id: randomUUID(),
                organizationId: input.organizationId,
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
        throw new CountingConflictError(
          'The inventory session changed while it was being approved.',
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
          items: {
            include: {
              attempts: {
                orderBy: { attemptNumber: 'asc' },
              },
            },
          },
        },
      });
      if (!fullSession) {
        throw new CountingNotFoundError('Inventory session');
      }
      return PrismaCountingMapper.toSession(fullSession);
    });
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
      throw new CountingConflictError(
        'Only an active inventory session can be cancelled.',
      );
    }
    const session = await this.findSessionById(
      input.organizationId,
      input.sessionId,
    );
    if (!session) {
      throw new CountingNotFoundError('Inventory session');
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
          items: {
            include: {
              attempts: {
                orderBy: { attemptNumber: 'asc' },
              },
            },
          },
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

  private async applyCountDelta(
    tx: Prisma.TransactionClient,
    organizationId: string,
    productId: string,
    warehouseId: string,
    delta: Prisma.Decimal,
  ): Promise<Prisma.Decimal> {
    if (delta.isPositive()) {
      const balance = await tx.stockBalance.upsert({
        where: {
          organizationId_productId_warehouseId: {
            organizationId,
            productId,
            warehouseId,
          },
        },
        create: {
          organizationId,
          productId,
          warehouseId,
          quantity: delta,
          version: 0,
        },
        update: {
          quantity: { increment: delta },
          version: { increment: 1 },
        },
        select: { quantity: true },
      });
      return balance.quantity;
    }

    const absDelta = delta.abs();
    const updated = await tx.stockBalance.updateMany({
      where: {
        organizationId,
        productId,
        warehouseId,
        quantity: { gte: absDelta },
      },
      data: {
        quantity: { decrement: absDelta },
        version: { increment: 1 },
      },
    });
    if (updated.count !== 1) {
      throw new CountingValidationError(
        'A count adjustment would make stock negative.',
      );
    }
    const balance = await tx.stockBalance.findUnique({
      where: {
        organizationId_productId_warehouseId: {
          organizationId,
          productId,
          warehouseId,
        },
      },
      select: { quantity: true },
    });
    if (!balance) {
      throw new CountingNotFoundError('Stock balance');
    }
    return balance.quantity;
  }
}

export { COUNTING_REPOSITORY };