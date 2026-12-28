import { ParseContractUuidPipe } from '@shared/validation/parse-contract-uuid.pipe.js';
import {
  Body,
  Controller,
  Delete,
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
import { StartInventoryCountUseCase } from '@counting/application/use-cases/start-inventory-count.use-case.js';
import { RecordPhysicalQuantitiesUseCase } from '@counting/application/use-cases/record-physical-quantities.use-case.js';
import { ReviewCountDifferencesUseCase } from '@counting/application/use-cases/review-count-differences.use-case.js';
import { ApproveInventoryAdjustmentsUseCase } from '@counting/application/use-cases/approve-inventory-adjustments.use-case.js';
import { CancelInventoryCountUseCase } from '@counting/application/use-cases/cancel-inventory-count.use-case.js';
import { ViewPreviousCountsUseCase } from '@counting/application/use-cases/view-previous-counts.use-case.js';
import { StartInventoryCountDto } from './dtos/start-inventory-count.dto.js';
import { RecordPhysicalQuantitiesDto } from './dtos/record-physical-quantities.dto.js';
import { ReviewCountDifferencesDto } from './dtos/review-count-differences.dto.js';
import { ApproveInventoryAdjustmentsDto } from './dtos/approve-inventory-adjustments.dto.js';
import { CancelInventoryCountDto } from './dtos/cancel-inventory-count.dto.js';
import { ViewPreviousCountsDto } from './dtos/view-previous-counts.dto.js';
import type {
  CountingAttemptDto,
  CountingDifferenceDto,
  CountingPageDto,
  CountingSessionDto,
} from './dtos/counting-response.dto.js';
import {
  toCountingDifferenceDto,
  toCountingPageDto,
  toCountingSessionDto,
} from './mappers/counting-response.mapper.js';

@Controller('inventory-counts')
export class CountingController {
  constructor(
    private readonly startCount: StartInventoryCountUseCase,
    private readonly recordQuantities: RecordPhysicalQuantitiesUseCase,
    private readonly reviewDifferences: ReviewCountDifferencesUseCase,
    private readonly approveCount: ApproveInventoryAdjustmentsUseCase,
    private readonly cancelCount: CancelInventoryCountUseCase,
    private readonly previousCounts: ViewPreviousCountsUseCase,
  ) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @UseGuards(JwtAuthGuard)
  async start(
    @CurrentUser() user: JwtAuthUser,
    @Body() dto: StartInventoryCountDto,
  ): Promise<CountingSessionDto> {
    const session = await this.startCount.execute(this.requireContext(user), {
      warehouseId: dto.warehouseId,
      name: dto.name,
    });
    return toCountingSessionDto(session);
  }

  @Post(':sessionId/items')
  @HttpCode(HttpStatus.CREATED)
  @UseGuards(JwtAuthGuard)
  async record(
    @CurrentUser() user: JwtAuthUser,
    @Param('sessionId', new ParseContractUuidPipe('Count session'))
    sessionId: string,
    @Body() dto: RecordPhysicalQuantitiesDto,
  ): Promise<CountingAttemptDto> {
    const attempt = await this.recordQuantities.execute(
      this.requireContext(user),
      {
        sessionId,
        itemId: dto.itemId,
        countedQuantity: dto.countedQuantity,
        notes: dto.notes,
      },
    );
    return {
      id: attempt.id,
      inventoryItemId: attempt.inventoryItemId,
      countedByMemberId: attempt.countedByMemberId,
      attemptNumber: attempt.attemptNumber,
      countedQuantity: attempt.countedQuantity,
      notes: attempt.notes,
      isAccepted: attempt.isAccepted,
      countedAt: attempt.countedAt.toISOString(),
    };
  }

  @Get(':sessionId/differences')
  @UseGuards(JwtAuthGuard)
  async review(
    @CurrentUser() user: JwtAuthUser,
    @Param('sessionId', new ParseContractUuidPipe('Count session'))
    sessionId: string,
  ): Promise<CountingDifferenceDto[]> {
    const differences = await this.reviewDifferences.execute(
      this.requireContext(user),
      sessionId,
    );
    return differences.map(toCountingDifferenceDto);
  }

  @Post(':sessionId/approve')
  @HttpCode(HttpStatus.OK)
  @UseGuards(JwtAuthGuard)
  async approve(
    @CurrentUser() user: JwtAuthUser,
    @Param('sessionId', new ParseContractUuidPipe('Count session'))
    sessionId: string,
  ): Promise<CountingSessionDto> {
    const session = await this.approveCount.execute(
      this.requireContext(user),
      sessionId,
    );
    return toCountingSessionDto(session);
  }

  @Delete(':sessionId')
  @HttpCode(HttpStatus.NO_CONTENT)
  @UseGuards(JwtAuthGuard)
  async cancel(
    @CurrentUser() user: JwtAuthUser,
    @Param('sessionId', new ParseContractUuidPipe('Count session'))
    sessionId: string,
    @Body() dto: CancelInventoryCountDto,
  ): Promise<void> {
    await this.cancelCount.execute(
      this.requireContext(user),
      sessionId,
      dto.reason,
    );
  }

  @Get()
  @UseGuards(JwtAuthGuard)
  async previous(
    @CurrentUser() user: JwtAuthUser,
    @Query() dto: ViewPreviousCountsDto,
  ): Promise<CountingPageDto> {
    const page = await this.previousCounts.execute(this.requireContext(user), {
      warehouseId: dto.warehouseId,
      page: dto.page ?? 1,
      limit: dto.limit ?? 20,
    });
    return toCountingPageDto(page);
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
