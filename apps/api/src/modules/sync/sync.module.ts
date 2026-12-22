import { Module } from '@nestjs/common';
import { AuthRbacModule } from '@auth-rbac/auth-rbac.module.js';
import { CatalogModule } from '@catalog/catalog.module.js';
import { InventoryModule } from '@inventory/inventory.module.js';
import { SYNC_REPOSITORY } from './domain/ports/sync.repository.port.js';
import { PrismaSyncRepository } from './infrastructure/persistence/prisma-sync.repository.js';
import { SyncController } from './presentation/sync.controller.js';
import { SyncAuthorizer } from './application/services/sync-authorizer.js';
import { AccessCachedDataUseCase } from './application/use-cases/access-cached-data.use-case.js';
import { RecordOfflineOperationsUseCase } from './application/use-cases/record-offline-operations.use-case.js';
import { SynchronizePendingOperationsUseCase } from './application/use-cases/synchronize-pending-operations.use-case.js';
import { InspectSynchronizationStatusUseCase } from './application/use-cases/inspect-synchronization-status.use-case.js';
import { ResolveSynchronizationConflictsUseCase } from './application/use-cases/resolve-synchronization-conflicts.use-case.js';
import { RetryFailedOperationsUseCase } from './application/use-cases/retry-failed-operations.use-case.js';
import { PullChangesUseCase } from './application/use-cases/pull-changes.use-case.js';

@Module({
  imports: [AuthRbacModule, CatalogModule, InventoryModule],
  controllers: [SyncController],
  providers: [
    PrismaSyncRepository,
    {
      provide: SYNC_REPOSITORY,
      useClass: PrismaSyncRepository,
    },
    SyncAuthorizer,
    AccessCachedDataUseCase,
    RecordOfflineOperationsUseCase,
    SynchronizePendingOperationsUseCase,
    InspectSynchronizationStatusUseCase,
    ResolveSynchronizationConflictsUseCase,
    RetryFailedOperationsUseCase,
    PullChangesUseCase,
  ],
})
export class SyncModule {}