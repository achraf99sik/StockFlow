import { ParseContractUuidPipe } from '@shared/validation/parse-contract-uuid.pipe.js';
import {
  Body,
  Controller,
  Get,
  Header,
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
import { RecordStockReceiptUseCase } from '@inventory/application/use-cases/record-stock-receipt.use-case.js';
import { RecordStockIssueUseCase } from '@inventory/application/use-cases/record-stock-issue.use-case.js';
import { TransferStockUseCase } from '@inventory/application/use-cases/transfer-stock.use-case.js';
import { AdjustStockUseCase } from '@inventory/application/use-cases/adjust-stock.use-case.js';
import { ReverseStockMovementUseCase } from '@inventory/application/use-cases/reverse-stock-movement.use-case.js';
import { ViewStockBalancesUseCase } from '@inventory/application/use-cases/view-stock-balances.use-case.js';
import { ViewMovementHistoryUseCase } from '@inventory/application/use-cases/view-movement-history.use-case.js';
import { ExportMovementHistoryUseCase } from '@inventory/application/use-cases/export-movement-history.use-case.js';
import { RecordStockReceiptDto } from './dtos/record-stock-receipt.dto.js';
import { RecordStockIssueDto } from './dtos/record-stock-issue.dto.js';
import { TransferStockDto } from './dtos/transfer-stock.dto.js';
import { AdjustStockDto } from './dtos/adjust-stock.dto.js';
import { ReverseStockMovementDto } from './dtos/reverse-stock-movement.dto.js';
import { ViewStockBalancesDto } from './dtos/view-stock-balances.dto.js';
import { ViewMovementHistoryDto } from './dtos/view-movement-history.dto.js';
import type {
  InventoryMovementDto,
  InventoryPageDto,
  InventoryStockBalanceDto,
} from './dtos/inventory-response.dto.js';
import {
  toInventoryBalancePageDto,
  toInventoryMovementDto,
  toInventoryMovementPageDto,
  toInventoryStockBalanceDto,
} from './mappers/inventory-response.mapper.js';

@Controller('inventory')
export class InventoryController {
  constructor(
    private readonly receipt: RecordStockReceiptUseCase,
    private readonly issue: RecordStockIssueUseCase,
    private readonly transfer: TransferStockUseCase,
    private readonly adjustment: AdjustStockUseCase,
    private readonly reversal: ReverseStockMovementUseCase,
    private readonly balances: ViewStockBalancesUseCase,
    private readonly history: ViewMovementHistoryUseCase,
    private readonly exportHistory: ExportMovementHistoryUseCase,
  ) {}

  @Post('receipts')
  @HttpCode(HttpStatus.CREATED)
  @UseGuards(JwtAuthGuard)
  async recordReceipt(
    @CurrentUser() user: JwtAuthUser,
    @Body() dto: RecordStockReceiptDto,
  ): Promise<InventoryMovementDto> {
    const movement = await this.receipt.execute(this.requireContext(user), {
      ...dto,
      occurredAt: dto.occurredAt ? new Date(dto.occurredAt) : undefined,
    });
    return toInventoryMovementDto(movement);
  }

  @Post('issues')
  @HttpCode(HttpStatus.CREATED)
  @UseGuards(JwtAuthGuard)
  async recordIssue(
    @CurrentUser() user: JwtAuthUser,
    @Body() dto: RecordStockIssueDto,
  ): Promise<InventoryMovementDto> {
    const movement = await this.issue.execute(this.requireContext(user), {
      ...dto,
      occurredAt: dto.occurredAt ? new Date(dto.occurredAt) : undefined,
    });
    return toInventoryMovementDto(movement);
  }

  @Post('transfers')
  @HttpCode(HttpStatus.CREATED)
  @UseGuards(JwtAuthGuard)
  async transferStock(
    @CurrentUser() user: JwtAuthUser,
    @Body() dto: TransferStockDto,
  ): Promise<InventoryMovementDto> {
    const movement = await this.transfer.execute(this.requireContext(user), {
      ...dto,
      occurredAt: dto.occurredAt ? new Date(dto.occurredAt) : undefined,
    });
    return toInventoryMovementDto(movement);
  }

  @Post('adjustments')
  @HttpCode(HttpStatus.CREATED)
  @UseGuards(JwtAuthGuard)
  async adjustStock(
    @CurrentUser() user: JwtAuthUser,
    @Body() dto: AdjustStockDto,
  ): Promise<InventoryMovementDto> {
    const movement = await this.adjustment.execute(this.requireContext(user), {
      ...dto,
      occurredAt: dto.occurredAt ? new Date(dto.occurredAt) : undefined,
    });
    return toInventoryMovementDto(movement);
  }

  @Post('movements/:movementId/reverse')
  @HttpCode(HttpStatus.CREATED)
  @UseGuards(JwtAuthGuard)
  async reverseMovement(
    @CurrentUser() user: JwtAuthUser,
    @Param('movementId', new ParseContractUuidPipe('Stock movement'))
    movementId: string,
    @Body() dto: ReverseStockMovementDto,
  ): Promise<InventoryMovementDto> {
    const movement = await this.reversal.execute(this.requireContext(user), {
      movementId,
      ...dto,
    });
    return toInventoryMovementDto(movement);
  }

  @Get('balances')
  @UseGuards(JwtAuthGuard)
  async listBalances(
    @CurrentUser() user: JwtAuthUser,
    @Query() dto: ViewStockBalancesDto,
  ): Promise<InventoryPageDto<InventoryStockBalanceDto>> {
    const page = await this.balances.execute(this.requireContext(user), {
      productId: dto.productId,
      warehouseId: dto.warehouseId,
      page: dto.page ?? 1,
      limit: dto.limit ?? 20,
    });
    return toInventoryBalancePageDto(page);
  }

  @Get('balances/low-stock')
  @UseGuards(JwtAuthGuard)
  async listLowStock(
    @CurrentUser() user: JwtAuthUser,
  ): Promise<InventoryStockBalanceDto[]> {
    const balances = await this.balances.lowStock(this.requireContext(user));
    return balances.map(toInventoryStockBalanceDto);
  }

  @Get('movements')
  @UseGuards(JwtAuthGuard)
  async listMovements(
    @CurrentUser() user: JwtAuthUser,
    @Query() dto: ViewMovementHistoryDto,
  ): Promise<InventoryPageDto<InventoryMovementDto>> {
    const page = await this.history.execute(this.requireContext(user), {
      from: dto.from ? new Date(dto.from) : undefined,
      to: dto.to ? new Date(dto.to) : undefined,
      type: dto.type,
      productId: dto.productId,
      warehouseId: dto.warehouseId,
      page: dto.page ?? 1,
      limit: dto.limit ?? 20,
    });
    return toInventoryMovementPageDto(page);
  }

  @Get('movements/export')
  @UseGuards(JwtAuthGuard)
  @Header('Content-Type', 'text/csv')
  async exportMovements(
    @CurrentUser() user: JwtAuthUser,
    @Query() dto: ViewMovementHistoryDto,
  ): Promise<string> {
    return this.exportHistory.execute(this.requireContext(user), {
      from: dto.from ? new Date(dto.from) : undefined,
      to: dto.to ? new Date(dto.to) : undefined,
      type: dto.type,
      productId: dto.productId,
      warehouseId: dto.warehouseId,
      page: dto.page ?? 1,
      limit: dto.limit ?? 1000,
    });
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
