import { Injectable } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { isDeepStrictEqual } from 'node:util';
import { Prisma } from '@prisma/types/client.js';
import { PrismaService } from '@prisma/prisma.service.js';
import {
  type EnsureDeviceInput,
  type RecordOperationsInput,
  type SyncRepositoryPort,
  type SyncStatusSummary,
} from '@sync/domain/ports/sync.repository.port.js';
import {
  SyncConflictError,
  SyncDeviceNotFoundError,
  SyncOperationNotConflictedError,
} from '@sync/domain/errors/sync-domain.errors.js';
import { PrismaSyncMapper } from './prisma-sync.mapper.js';

@Injectable()
export class PrismaSyncRepository implements SyncRepositoryPort {
  constructor(private readonly prisma: PrismaService) {}

  async ensureDevice(input: EnsureDeviceInput) {
    const row = await this.prisma.device.upsert({
      where: {
        id_organizationId: {
          id: input.deviceId,
          organizationId: input.organizationId,
        },
      },
      create: {
        id: input.deviceId,
        organizationId: input.organizationId,
        memberId: input.memberId,
        name: input.name,
        platform: input.platform,
      },
      update: {
        name: input.name,
        platform: input.platform,
        revokedAt: null,
      },
    });
    return PrismaSyncMapper.toDevice(row);
  }

  async recordOperations(input: RecordOperationsInput) {
    const rows = [];
    for (const operation of input.operations) {
      const row = await this.prisma.syncOperation.upsert({
        where: {
          organizationId_operationId: {
            organizationId: input.organizationId,
            operationId: operation.operationId,
          },
        },
        create: {
          id: randomUUID(),
          organizationId: input.organizationId,
          deviceId: input.deviceId,
          operationId: operation.operationId,
          operationType: operation.operationType,
          entityType: operation.entityType,
          entityId: operation.entityId,
          payload: operation.payload as Prisma.InputJsonValue,
          baseVersion: operation.baseVersion,
          clientCreatedAt: operation.clientCreatedAt,
          status: 'PENDING',
          nextRetryAt: new Date(),
        },
        update: {},
      });
      const mapped = PrismaSyncMapper.toOperation(row);
      const sameOperation =
        mapped.deviceId === input.deviceId &&
        mapped.operationType === operation.operationType &&
        mapped.entityType === operation.entityType &&
        (mapped.entityId ?? null) === (operation.entityId ?? null) &&
        (mapped.baseVersion ?? null) === (operation.baseVersion ?? null) &&
        (mapped.clientCreatedAt?.getTime() ?? null) ===
          (operation.clientCreatedAt?.getTime() ?? null) &&
        isDeepStrictEqual(mapped.payload, operation.payload);
      if (!sameOperation) {
        throw new SyncConflictError(
          'The operation ID was already used with a different payload.',
          { operationId: operation.operationId },
          'SYNC_IDEMPOTENCY_CONFLICT',
        );
      }
      rows.push(mapped);
    }
    return rows;
  }

  async findOperation(organizationId: string, operationId: string) {
    const row = await this.prisma.syncOperation.findUnique({
      where: {
        organizationId_operationId: {
          organizationId,
          operationId,
        },
      },
    });
    return row ? PrismaSyncMapper.toOperation(row) : null;
  }

  async claimNextOperation(
    organizationId: string,
    deviceId: string,
    workerId: string,
  ) {
    return this.prisma.$transaction(async (tx) => {
      const operation = await tx.syncOperation.findFirst({
        where: {
          organizationId,
          deviceId,
          status: { in: ['PENDING', 'RETRY'] },
          nextRetryAt: { lte: new Date() },
        },
        orderBy: [{ clientCreatedAt: 'asc' }, { createdAt: 'asc' }],
      });
      if (!operation) return null;

      const claimed = await tx.syncOperation.updateMany({
        where: {
          id: operation.id,
          organizationId,
          status: { in: ['PENDING', 'RETRY'] },
          nextRetryAt: { lte: new Date() },
        },
        data: {
          status: 'PROCESSING',
          lockedAt: new Date(),
          lockedBy: workerId,
          attempts: { increment: 1 },
        },
      });
      if (claimed.count !== 1) return null;

      const row = await tx.syncOperation.findUnique({
        where: { id: operation.id },
      });
      return row ? PrismaSyncMapper.toOperation(row) : null;
    });
  }

  async markOperationAccepted(
    organizationId: string,
    operationId: string,
    result: Record<string, unknown>,
  ) {
    await this.prisma.syncOperation.update({
      where: {
        organizationId_operationId: {
          organizationId,
          operationId,
        },
      },
      data: {
        status: 'ACCEPTED',
        result: result as Prisma.InputJsonValue,
        processedAt: new Date(),
        lockedAt: null,
        lockedBy: null,
        errorMessage: null,
      },
    });
  }

  async markOperationRejected(
    organizationId: string,
    operationId: string,
    errorMessage: string,
  ) {
    await this.prisma.syncOperation.update({
      where: {
        organizationId_operationId: {
          organizationId,
          operationId,
        },
      },
      data: {
        status: 'REJECTED',
        processedAt: new Date(),
        lockedAt: null,
        lockedBy: null,
        errorMessage,
      },
    });
  }

  async markOperationConflict(
    organizationId: string,
    operationId: string,
    errorMessage: string,
  ) {
    await this.prisma.syncOperation.update({
      where: {
        organizationId_operationId: {
          organizationId,
          operationId,
        },
      },
      data: {
        status: 'CONFLICT',
        processedAt: new Date(),
        lockedAt: null,
        lockedBy: null,
        errorMessage,
      },
    });
  }

  async markOperationRetry(
    organizationId: string,
    operationId: string,
    errorMessage: string,
  ) {
    await this.prisma.syncOperation.update({
      where: {
        organizationId_operationId: {
          organizationId,
          operationId,
        },
      },
      data: {
        status: 'RETRY',
        nextRetryAt: new Date(Date.now() + 30_000),
        processedAt: null,
        lockedAt: null,
        lockedBy: null,
        errorMessage,
      },
    });
  }

  async updateDeviceLastSync(organizationId: string, deviceId: string) {
    await this.prisma.device.update({
      where: {
        id_organizationId: {
          id: deviceId,
          organizationId,
        },
      },
      data: { lastSyncAt: new Date() },
    });
  }

  async getStatus(
    organizationId: string,
    deviceId: string,
  ): Promise<SyncStatusSummary> {
    const [device, rows] = await Promise.all([
      this.prisma.device.findFirst({
        where: { id: deviceId, organizationId },
        select: { lastSyncAt: true },
      }),
      this.prisma.syncOperation.groupBy({
        by: ['status'],
        where: { organizationId, deviceId },
        _count: { _all: true },
      }),
    ]);
    if (!device) {
      throw new SyncDeviceNotFoundError(deviceId);
    }

    const counts = {
      PENDING: 0,
      PROCESSING: 0,
      ACCEPTED: 0,
      REJECTED: 0,
      CONFLICT: 0,
      RETRY: 0,
      FAILED: 0,
    };
    for (const row of rows) {
      counts[row.status] = row._count._all;
    }

    return {
      deviceId,
      lastSyncAt: device.lastSyncAt,
      counts,
      pending: counts.PENDING,
      retry: counts.RETRY,
      conflicted: counts.CONFLICT,
      failed: counts.REJECTED + counts.FAILED,
      accepted: counts.ACCEPTED,
    };
  }

  async resolveConflict(
    organizationId: string,
    operationId: string,
    resolution: 'REJECTED' | 'RETRY',
  ) {
    const operation = await this.prisma.syncOperation.findUnique({
      where: {
        organizationId_operationId: {
          organizationId,
          operationId,
        },
      },
    });
    if (!operation) {
      throw new SyncOperationNotConflictedError(operationId);
    }
    if (operation.status !== 'CONFLICT') {
      throw new SyncOperationNotConflictedError(operationId, operation.status);
    }

    const row = await this.prisma.syncOperation.update({
      where: { id: operation.id },
      data: {
        status: resolution,
        nextRetryAt:
          resolution === 'RETRY' ? new Date() : operation.nextRetryAt,
        processedAt: resolution === 'REJECTED' ? new Date() : null,
        errorMessage:
          resolution === 'REJECTED'
            ? 'Conflict resolved by manager'
            : operation.errorMessage,
      },
    });
    return PrismaSyncMapper.toOperation(row);
  }

  async retryFailed(organizationId: string, deviceId: string) {
    const updated = await this.prisma.syncOperation.updateMany({
      where: {
        organizationId,
        deviceId,
        status: { in: ['REJECTED', 'FAILED'] },
      },
      data: {
        status: 'RETRY',
        nextRetryAt: new Date(),
        processedAt: null,
        lockedAt: null,
        lockedBy: null,
      },
    });
    return updated.count;
  }

  async appendChange(
    organizationId: string,
    entityType: Parameters<SyncRepositoryPort['appendChange']>[1],
    entityId: string,
    changeType: Parameters<SyncRepositoryPort['appendChange']>[3],
    payload: Record<string, unknown>,
    operationId?: string,
  ) {
    return this.prisma.$transaction(async (tx) => {
      if (operationId) {
        const existing = await tx.syncChange.findFirst({
          where: {
            organizationId,
            entityId,
            payload: {
              path: ['operationId'],
              equals: operationId,
            },
          },
          orderBy: { sequence: 'asc' },
        });
        if (existing) {
          return PrismaSyncMapper.toChange(existing);
        }
      }

      const organization = await tx.organization.update({
        where: { id: organizationId },
        data: { nextChangeSequence: { increment: 1n } },
        select: { nextChangeSequence: true },
      });
      const row = await tx.syncChange.create({
        data: {
          id: randomUUID(),
          organizationId,
          sequence: organization.nextChangeSequence,
          entityType,
          entityId,
          changeType,
          payload: {
            ...(payload as Record<string, unknown>),
            ...(operationId ? { operationId } : {}),
          } as Prisma.InputJsonValue,
        },
      });
      return PrismaSyncMapper.toChange(row);
    });
  }

  async pullChanges(
    organizationId: string,
    afterSequence: bigint,
    limit: number,
  ) {
    const rows = await this.prisma.syncChange.findMany({
      where: {
        organizationId,
        sequence: { gt: afterSequence },
      },
      orderBy: { sequence: 'asc' },
      take: limit,
    });
    const changes = rows.map(PrismaSyncMapper.toChange);
    return {
      changes,
      nextSequence:
        changes.length > 0 ? changes[changes.length - 1].sequence : afterSequence,
    };
  }
}
