import { Module } from '@nestjs/common';
import { AuthRbacModule } from '@auth-rbac/auth-rbac.module.js';
import {
  COUNTING_REPOSITORY,
} from './domain/ports/counting.repository.port.js';
import { PrismaCountingRepository } from './infrastructure/persistence/prisma-counting.repository.js';
import { CountingController } from './presentation/counting.controller.js';
import { CountingAuthorizer } from './application/services/counting-authorizer.js';
import { StartInventoryCountUseCase } from './application/use-cases/start-inventory-count.use-case.js';
import { RecordPhysicalQuantitiesUseCase } from './application/use-cases/record-physical-quantities.use-case.js';
import { ReviewCountDifferencesUseCase } from './application/use-cases/review-count-differences.use-case.js';
import { ApproveInventoryAdjustmentsUseCase } from './application/use-cases/approve-inventory-adjustments.use-case.js';
import { CancelInventoryCountUseCase } from './application/use-cases/cancel-inventory-count.use-case.js';
import { ViewPreviousCountsUseCase } from './application/use-cases/view-previous-counts.use-case.js';

@Module({
  imports: [AuthRbacModule],
  controllers: [CountingController],
  providers: [
    PrismaCountingRepository,
    {
      provide: COUNTING_REPOSITORY,
      useClass: PrismaCountingRepository,
    },
    CountingAuthorizer,
    StartInventoryCountUseCase,
    RecordPhysicalQuantitiesUseCase,
    ReviewCountDifferencesUseCase,
    ApproveInventoryAdjustmentsUseCase,
    CancelInventoryCountUseCase,
    ViewPreviousCountsUseCase,
  ],
})
export class CountingModule {}