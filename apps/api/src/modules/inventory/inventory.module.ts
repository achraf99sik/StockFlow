import { Module } from '@nestjs/common';
import { AuthRbacModule } from '@auth-rbac/auth-rbac.module.js';
import {
  INVENTORY_REPOSITORY,
} from './domain/ports/inventory.repository.port.js';
import { PrismaInventoryRepository } from './infrastructure/persistence/prisma-inventory.repository.js';
import { InventoryController } from './presentation/inventory.controller.js';
import { InventoryAuthorizer } from './application/services/inventory-authorizer.js';
import { RecordStockReceiptUseCase } from './application/use-cases/record-stock-receipt.use-case.js';
import { RecordStockIssueUseCase } from './application/use-cases/record-stock-issue.use-case.js';
import { TransferStockUseCase } from './application/use-cases/transfer-stock.use-case.js';
import { AdjustStockUseCase } from './application/use-cases/adjust-stock.use-case.js';
import { ReverseStockMovementUseCase } from './application/use-cases/reverse-stock-movement.use-case.js';
import { ViewStockBalancesUseCase } from './application/use-cases/view-stock-balances.use-case.js';
import { ViewMovementHistoryUseCase } from './application/use-cases/view-movement-history.use-case.js';
import { ExportMovementHistoryUseCase } from './application/use-cases/export-movement-history.use-case.js';

@Module({
  imports: [AuthRbacModule],
  controllers: [InventoryController],
  providers: [
    PrismaInventoryRepository,
    {
      provide: INVENTORY_REPOSITORY,
      useClass: PrismaInventoryRepository,
    },
    InventoryAuthorizer,
    RecordStockReceiptUseCase,
    RecordStockIssueUseCase,
    TransferStockUseCase,
    AdjustStockUseCase,
    ReverseStockMovementUseCase,
    ViewStockBalancesUseCase,
    ViewMovementHistoryUseCase,
    ExportMovementHistoryUseCase,
  ],
  exports: [INVENTORY_REPOSITORY],
})
export class InventoryModule {}