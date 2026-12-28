import { ParseContractUuidPipe } from '@shared/validation/parse-contract-uuid.pipe.js';
import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  Query,
  UnauthorizedException,
  UseGuards,
} from '@nestjs/common';
import { JwtAuthGuard } from '@auth-rbac/infrastructure/auth/jwt-auth.guard.js';
import { CurrentUser } from '@shared/http/current-user.decorator.js';
import type { JwtAuthUser } from '@shared/http/auth-request.types.js';
import { AccessCachedDataUseCase } from '@sync/application/use-cases/access-cached-data.use-case.js';
import { RecordOfflineOperationsUseCase } from '@sync/application/use-cases/record-offline-operations.use-case.js';
import { SynchronizePendingOperationsUseCase } from '@sync/application/use-cases/synchronize-pending-operations.use-case.js';
import { InspectSynchronizationStatusUseCase } from '@sync/application/use-cases/inspect-synchronization-status.use-case.js';
import { ResolveSynchronizationConflictsUseCase } from '@sync/application/use-cases/resolve-synchronization-conflicts.use-case.js';
import { RetryFailedOperationsUseCase } from '@sync/application/use-cases/retry-failed-operations.use-case.js';
import { PullChangesUseCase } from '@sync/application/use-cases/pull-changes.use-case.js';
import { RecordOfflineOperationsDto } from './dtos/record-offline-operations.dto.js';
import { SynchronizePendingOperationsDto } from './dtos/synchronize-pending-operations.dto.js';
import { InspectSynchronizationStatusDto } from './dtos/inspect-synchronization-status.dto.js';
import { ResolveSynchronizationConflictDto } from './dtos/resolve-synchronization-conflicts.dto.js';
import { RetryFailedOperationsDto } from './dtos/retry-failed-operations.dto.js';
import { PullChangesDto } from './dtos/pull-changes.dto.js';
import type { CachedDataResponseDto } from './dtos/sync-response.dto.js';
import type {
  SyncChangeDto,
  SyncOperationDtoResponse,
  SyncStatusDto,
} from './dtos/sync-response.dto.js';
import {
  toSyncChangeDto,
  toSyncOperationDto,
  toSyncStatusDto,
} from './mappers/sync-response.mapper.js';
import {
  toCatalogProductDto,
  toCatalogWarehouseDto,
} from '@catalog/presentation/mappers/catalog-response.mapper.js';
import { toInventoryStockBalanceDto } from '@inventory/presentation/mappers/inventory-response.mapper.js';

@Controller('sync')
export class SyncController {
  constructor(
    private readonly accessCachedData: AccessCachedDataUseCase,
    private readonly recordOfflineOperations: RecordOfflineOperationsUseCase,
    private readonly synchronizePending: SynchronizePendingOperationsUseCase,
    private readonly inspectStatus: InspectSynchronizationStatusUseCase,
    private readonly resolveConflict: ResolveSynchronizationConflictsUseCase,
    private readonly retryFailed: RetryFailedOperationsUseCase,
    private readonly pullChanges: PullChangesUseCase,
  ) {}

  @Get('cached')
  @UseGuards(JwtAuthGuard)
  async cached(
    @CurrentUser() user: JwtAuthUser,
  ): Promise<CachedDataResponseDto> {
    const data = await this.accessCachedData.execute(this.requireContext(user));
    return {
      products: data.products.map(toCatalogProductDto),
      warehouses: data.warehouses.map(toCatalogWarehouseDto),
      stockBalances: data.stockBalances.map(toInventoryStockBalanceDto),
    };
  }

  @Post('operations')
  @HttpCode(HttpStatus.CREATED)
  @UseGuards(JwtAuthGuard)
  async recordOperations(
    @CurrentUser() user: JwtAuthUser,
    @Body() dto: RecordOfflineOperationsDto,
  ): Promise<SyncOperationDtoResponse[]> {
    const operations = await this.recordOfflineOperations.execute(
      this.requireContext(user),
      {
        deviceId: dto.deviceId,
        deviceName: dto.deviceName,
        platform: dto.platform,
        operations: dto.operations.map((operation) => ({
          operationId: operation.operationId,
          operationType: operation.operationType,
          entityType: operation.entityType,
          entityId: operation.entityId,
          payload: operation.payload,
          baseVersion: operation.baseVersion,
          clientCreatedAt: operation.clientCreatedAt
            ? new Date(operation.clientCreatedAt)
            : undefined,
        })),
      },
    );
    return operations.map(toSyncOperationDto);
  }

  @Post('synchronize')
  @HttpCode(HttpStatus.OK)
  @UseGuards(JwtAuthGuard)
  async synchronize(
    @CurrentUser() user: JwtAuthUser,
    @Body() dto: SynchronizePendingOperationsDto,
  ) {
    return this.synchronizePending.execute(this.requireContext(user), {
      deviceId: dto.deviceId,
    });
  }

  @Get('status')
  @UseGuards(JwtAuthGuard)
  async status(
    @CurrentUser() user: JwtAuthUser,
    @Query() dto: InspectSynchronizationStatusDto,
  ): Promise<SyncStatusDto> {
    const status = await this.inspectStatus.execute(this.requireContext(user), {
      deviceId: dto.deviceId,
    });
    return toSyncStatusDto(status);
  }

  @Post('operations/:operationId/resolve')
  @HttpCode(HttpStatus.OK)
  @UseGuards(JwtAuthGuard)
  async resolve(
    @CurrentUser() user: JwtAuthUser,
    @Param('operationId', new ParseContractUuidPipe('Operation'))
    operationId: string,
    @Body() dto: ResolveSynchronizationConflictDto,
  ): Promise<SyncOperationDtoResponse> {
    const operation = await this.resolveConflict.execute(
      this.requireContext(user),
      {
        operationId,
        resolution: dto.resolution,
      },
    );
    return toSyncOperationDto(operation);
  }

  @Post('retry')
  @HttpCode(HttpStatus.OK)
  @UseGuards(JwtAuthGuard)
  async retry(
    @CurrentUser() user: JwtAuthUser,
    @Body() dto: RetryFailedOperationsDto,
  ): Promise<{ retried: number }> {
    const retried = await this.retryFailed.execute(this.requireContext(user), {
      deviceId: dto.deviceId,
    });
    return { retried };
  }

  @Get('changes')
  @UseGuards(JwtAuthGuard)
  async changes(
    @CurrentUser() user: JwtAuthUser,
    @Query() dto: PullChangesDto,
  ): Promise<{ changes: SyncChangeDto[]; nextSequence: string }> {
    const result = await this.pullChanges.execute(this.requireContext(user), {
      afterSequence: dto.after ?? 0,
      limit: dto.limit ?? 100,
    });
    return {
      changes: result.changes.map(toSyncChangeDto),
      nextSequence: result.nextSequence.toString(),
    };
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
