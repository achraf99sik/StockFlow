import {
  AdjustStockRequestSchema,
  RecordStockIssueRequestSchema,
  RecordStockReceiptRequestSchema,
  ReverseStockMovementRequestSchema,
  TransferStockRequestSchema,
  ViewMovementHistoryQuerySchema,
  ViewStockBalancesQuerySchema,
  type AdjustStockRequest,
  type RecordStockIssueRequest,
  type RecordStockReceiptRequest,
  type ReverseStockMovementRequest,
  type TransferStockRequest,
  type ViewMovementHistoryQuery,
  type ViewStockBalancesQuery,
} from '@stockflow/contracts';
import {
  Controller,
  Get,
  Header,
  HttpCode,
  HttpStatus,
  Post,
  UnauthorizedException,
  UseGuards,
} from '@nestjs/common';
import {
  ContractBody,
  ContractQuery,
  ContractUuidParam,
} from '@shared/validation/contract-request.decorators.js';
import { JwtAuthGuard } from '@auth-rbac/infrastructure/auth/jwt-auth.guard.js';
import { CurrentUser } from '@shared/http/current-user.decorator.js';
import type { JwtAuthUser } from '@shared/http/auth-request.types.js';
import { parseOptionalIsoDate } from '@shared/http/iso-date.js';
import { RecordStockReceiptUseCase } from '@inventory/application/use-cases/record-stock-receipt.use-case.js';
import { RecordStockIssueUseCase } from '@inventory/application/use-cases/record-stock-issue.use-case.js';
import { TransferStockUseCase } from '@inventory/application/use-cases/transfer-stock.use-case.js';
import { AdjustStockUseCase } from '@inventory/application/use-cases/adjust-stock.use-case.js';
import { ReverseStockMovementUseCase } from '@inventory/application/use-cases/reverse-stock-movement.use-case.js';
import { ViewStockBalancesUseCase } from '@inventory/application/use-cases/view-stock-balances.use-case.js';
import { ViewMovementHistoryUseCase } from '@inventory/application/use-cases/view-movement-history.use-case.js';
import { ExportMovementHistoryUseCase } from '@inventory/application/use-cases/export-movement-history.use-case.js';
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
    @ContractBody(RecordStockReceiptRequestSchema)
    dto: RecordStockReceiptRequest,
  ): Promise<InventoryMovementDto> {
    const movement = await this.receipt.execute(this.requireContext(user), {
      ...dto,
      occurredAt: parseOptionalIsoDate(dto.occurredAt),
    });
    return toInventoryMovementDto(movement);
  }

  @Post('issues')
  @HttpCode(HttpStatus.CREATED)
  @UseGuards(JwtAuthGuard)
  async recordIssue(
    @CurrentUser() user: JwtAuthUser,
    @ContractBody(RecordStockIssueRequestSchema)
    dto: RecordStockIssueRequest,
  ): Promise<InventoryMovementDto> {
    const movement = await this.issue.execute(this.requireContext(user), {
      ...dto,
      occurredAt: parseOptionalIsoDate(dto.occurredAt),
    });
    return toInventoryMovementDto(movement);
  }

  @Post('transfers')
  @HttpCode(HttpStatus.CREATED)
  @UseGuards(JwtAuthGuard)
  async transferStock(
    @CurrentUser() user: JwtAuthUser,
    @ContractBody(TransferStockRequestSchema) dto: TransferStockRequest,
  ): Promise<InventoryMovementDto> {
    const movement = await this.transfer.execute(this.requireContext(user), {
      ...dto,
      occurredAt: parseOptionalIsoDate(dto.occurredAt),
    });
    return toInventoryMovementDto(movement);
  }

  @Post('adjustments')
  @HttpCode(HttpStatus.CREATED)
  @UseGuards(JwtAuthGuard)
  async adjustStock(
    @CurrentUser() user: JwtAuthUser,
    @ContractBody(AdjustStockRequestSchema) dto: AdjustStockRequest,
  ): Promise<InventoryMovementDto> {
    const movement = await this.adjustment.execute(this.requireContext(user), {
      ...dto,
      occurredAt: parseOptionalIsoDate(dto.occurredAt),
    });
    return toInventoryMovementDto(movement);
  }

  @Post('movements/:movementId/reverse')
  @HttpCode(HttpStatus.CREATED)
  @UseGuards(JwtAuthGuard)
  async reverseMovement(
    @CurrentUser() user: JwtAuthUser,
    @ContractUuidParam('movementId', 'Stock movement') movementId: string,
    @ContractBody(ReverseStockMovementRequestSchema)
    dto: ReverseStockMovementRequest,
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
    @ContractQuery(ViewStockBalancesQuerySchema)
    dto: ViewStockBalancesQuery,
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
    @ContractQuery(ViewMovementHistoryQuerySchema)
    dto: ViewMovementHistoryQuery,
  ): Promise<InventoryPageDto<InventoryMovementDto>> {
    const page = await this.history.execute(this.requireContext(user), {
      from: parseOptionalIsoDate(dto.from),
      to: parseOptionalIsoDate(dto.to),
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
    @ContractQuery(ViewMovementHistoryQuerySchema)
    dto: ViewMovementHistoryQuery,
  ): Promise<string> {
    return this.exportHistory.execute(this.requireContext(user), {
      from: parseOptionalIsoDate(dto.from),
      to: parseOptionalIsoDate(dto.to),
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
