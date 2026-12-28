import {
  CreateBarcodeRequestSchema,
  CreateCategoryRequestSchema,
  CreateProductRequestSchema,
  CreateWarehouseRequestSchema,
  ImportProductsRequestSchema,
  SearchProductsQuerySchema,
  UpdateCategoryRequestSchema,
  UpdateProductRequestSchema,
  UpdateWarehouseRequestSchema,
  type CreateBarcodeRequest,
  type CreateCategoryRequest,
  type CreateProductRequest,
  type CreateWarehouseRequest,
  type ImportProductsRequest,
  type SearchProductsQuery,
  type UpdateCategoryRequest,
  type UpdateProductRequest,
  type UpdateWarehouseRequest,
} from '@stockflow/contracts';
import {
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Post,
  Put,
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
import { ManageCategoriesUseCase } from '@catalog/application/use-cases/manage-categories.use-case.js';
import { ManageProductsUseCase } from '@catalog/application/use-cases/manage-products.use-case.js';
import { ManageBarcodesUseCase } from '@catalog/application/use-cases/manage-barcodes.use-case.js';
import { SearchProductsUseCase } from '@catalog/application/use-cases/search-products.use-case.js';
import { ImportProductsUseCase } from '@catalog/application/use-cases/import-products.use-case.js';
import { ManageWarehousesUseCase } from '@catalog/application/use-cases/manage-warehouses.use-case.js';
import type {
  CatalogBarcodeDto,
  CatalogCategoryDto,
  CatalogProductDto,
  CatalogProductPageDto,
  CatalogWarehouseDto,
  CatalogWarehouseStockDto,
} from './dtos/catalog-response.dto.js';
import {
  toCatalogBarcodeDto,
  toCatalogCategoryDto,
  toCatalogProductDto,
  toCatalogProductPageDto,
  toCatalogWarehouseDto,
  toCatalogWarehouseStockDto,
} from './mappers/catalog-response.mapper.js';

@Controller('catalog')
export class CatalogController {
  constructor(
    private readonly categories: ManageCategoriesUseCase,
    private readonly products: ManageProductsUseCase,
    private readonly barcodes: ManageBarcodesUseCase,
    private readonly search: SearchProductsUseCase,
    private readonly importUseCase: ImportProductsUseCase,
    private readonly warehouses: ManageWarehousesUseCase,
  ) {}

  @Get('categories')
  @UseGuards(JwtAuthGuard)
  async listCategories(
    @CurrentUser() user: JwtAuthUser,
  ): Promise<CatalogCategoryDto[]> {
    const categories = await this.categories.list(this.requireContext(user));
    return categories.map(toCatalogCategoryDto);
  }

  @Get('warehouses')
  @UseGuards(JwtAuthGuard)
  async listWarehouses(
    @CurrentUser() user: JwtAuthUser,
  ): Promise<CatalogWarehouseDto[]> {
    const warehouses = await this.warehouses.list(this.requireContext(user));
    return warehouses.map(toCatalogWarehouseDto);
  }

  @Post('warehouses')
  @HttpCode(HttpStatus.CREATED)
  @UseGuards(JwtAuthGuard)
  async createWarehouse(
    @CurrentUser() user: JwtAuthUser,
    @ContractBody(CreateWarehouseRequestSchema) dto: CreateWarehouseRequest,
  ): Promise<CatalogWarehouseDto> {
    const warehouse = await this.warehouses.create(
      this.requireContext(user),
      dto,
    );
    return toCatalogWarehouseDto(warehouse);
  }

  @Get('warehouses/:warehouseId')
  @UseGuards(JwtAuthGuard)
  async findWarehouse(
    @CurrentUser() user: JwtAuthUser,
    @ContractUuidParam('warehouseId', 'Warehouse') warehouseId: string,
  ): Promise<CatalogWarehouseDto> {
    const warehouse = await this.warehouses.find(
      this.requireContext(user),
      warehouseId,
    );
    return toCatalogWarehouseDto(warehouse);
  }

  @Put('warehouses/:warehouseId')
  @UseGuards(JwtAuthGuard)
  async updateWarehouse(
    @CurrentUser() user: JwtAuthUser,
    @ContractUuidParam('warehouseId', 'Warehouse') warehouseId: string,
    @ContractBody(UpdateWarehouseRequestSchema) dto: UpdateWarehouseRequest,
  ): Promise<CatalogWarehouseDto> {
    const warehouse = await this.warehouses.update(this.requireContext(user), {
      warehouseId,
      ...dto,
    });
    return toCatalogWarehouseDto(warehouse);
  }

  @Delete('warehouses/:warehouseId')
  @HttpCode(HttpStatus.NO_CONTENT)
  @UseGuards(JwtAuthGuard)
  async archiveWarehouse(
    @CurrentUser() user: JwtAuthUser,
    @ContractUuidParam('warehouseId', 'Warehouse') warehouseId: string,
  ): Promise<void> {
    await this.warehouses.archive(this.requireContext(user), warehouseId);
  }

  @Get('warehouses/:warehouseId/stock')
  @UseGuards(JwtAuthGuard)
  async listWarehouseStock(
    @CurrentUser() user: JwtAuthUser,
    @ContractUuidParam('warehouseId', 'Warehouse') warehouseId: string,
  ): Promise<CatalogWarehouseStockDto[]> {
    const stock = await this.warehouses.listStock(
      this.requireContext(user),
      warehouseId,
    );
    return stock.map(toCatalogWarehouseStockDto);
  }

  @Get('warehouses/:warehouseId/products')
  @UseGuards(JwtAuthGuard)
  async listWarehouseProducts(
    @CurrentUser() user: JwtAuthUser,
    @ContractUuidParam('warehouseId', 'Warehouse') warehouseId: string,
  ): Promise<CatalogWarehouseStockDto[]> {
    const products = await this.warehouses.listProducts(
      this.requireContext(user),
      warehouseId,
    );
    return products.map(toCatalogWarehouseStockDto);
  }

  @Post('categories')
  @HttpCode(HttpStatus.CREATED)
  @UseGuards(JwtAuthGuard)
  async createCategory(
    @CurrentUser() user: JwtAuthUser,
    @ContractBody(CreateCategoryRequestSchema) dto: CreateCategoryRequest,
  ): Promise<CatalogCategoryDto> {
    const category = await this.categories.create(
      this.requireContext(user),
      dto,
    );
    return toCatalogCategoryDto(category);
  }

  @Put('categories/:categoryId')
  @UseGuards(JwtAuthGuard)
  async updateCategory(
    @CurrentUser() user: JwtAuthUser,
    @ContractUuidParam('categoryId', 'Category') categoryId: string,
    @ContractBody(UpdateCategoryRequestSchema) dto: UpdateCategoryRequest,
  ): Promise<CatalogCategoryDto> {
    const category = await this.categories.update(this.requireContext(user), {
      categoryId,
      ...dto,
    });
    return toCatalogCategoryDto(category);
  }

  @Delete('categories/:categoryId')
  @HttpCode(HttpStatus.NO_CONTENT)
  @UseGuards(JwtAuthGuard)
  async archiveCategory(
    @CurrentUser() user: JwtAuthUser,
    @ContractUuidParam('categoryId', 'Category') categoryId: string,
  ): Promise<void> {
    await this.categories.archive(this.requireContext(user), categoryId);
  }

  @Get('products')
  @UseGuards(JwtAuthGuard)
  async searchProducts(
    @CurrentUser() user: JwtAuthUser,
    @ContractQuery(SearchProductsQuerySchema) dto: SearchProductsQuery,
  ): Promise<CatalogProductPageDto> {
    const page = await this.search.execute(this.requireContext(user), {
      query: dto.query,
      categoryId: dto.categoryId,
      availability: dto.availability ?? 'ACTIVE',
      page: dto.page ?? 1,
      limit: dto.limit ?? 20,
    });
    return toCatalogProductPageDto(page);
  }

  @Get('products/:productId')
  @UseGuards(JwtAuthGuard)
  async findProduct(
    @CurrentUser() user: JwtAuthUser,
    @ContractUuidParam('productId', 'Product') productId: string,
  ): Promise<CatalogProductDto> {
    const product = await this.products.find(
      this.requireContext(user),
      productId,
    );
    return toCatalogProductDto(product);
  }

  @Post('products')
  @HttpCode(HttpStatus.CREATED)
  @UseGuards(JwtAuthGuard)
  async createProduct(
    @CurrentUser() user: JwtAuthUser,
    @ContractBody(CreateProductRequestSchema) dto: CreateProductRequest,
  ): Promise<CatalogProductDto> {
    const product = await this.products.create(this.requireContext(user), {
      ...dto,
      reorderLevel:
        dto.reorderLevel === undefined ? undefined : String(dto.reorderLevel),
      unitCost: dto.unitCost === undefined ? undefined : String(dto.unitCost),
    });
    return toCatalogProductDto(product);
  }

  @Put('products/:productId')
  @UseGuards(JwtAuthGuard)
  async updateProduct(
    @CurrentUser() user: JwtAuthUser,
    @ContractUuidParam('productId', 'Product') productId: string,
    @ContractBody(UpdateProductRequestSchema) dto: UpdateProductRequest,
  ): Promise<CatalogProductDto> {
    const product = await this.products.update(this.requireContext(user), {
      productId,
      ...dto,
      reorderLevel:
        dto.reorderLevel === undefined
          ? undefined
          : dto.reorderLevel === null
            ? null
            : String(dto.reorderLevel),
      unitCost:
        dto.unitCost === undefined
          ? undefined
          : dto.unitCost === null
            ? null
            : String(dto.unitCost),
    });
    return toCatalogProductDto(product);
  }

  @Delete('products/:productId')
  @HttpCode(HttpStatus.NO_CONTENT)
  @UseGuards(JwtAuthGuard)
  async archiveProduct(
    @CurrentUser() user: JwtAuthUser,
    @ContractUuidParam('productId', 'Product') productId: string,
  ): Promise<void> {
    await this.products.archive(this.requireContext(user), productId);
  }

  @Get('products/:productId/barcodes')
  @UseGuards(JwtAuthGuard)
  async listBarcodes(
    @CurrentUser() user: JwtAuthUser,
    @ContractUuidParam('productId', 'Product') productId: string,
  ): Promise<CatalogBarcodeDto[]> {
    const barcodes = await this.barcodes.list(
      this.requireContext(user),
      productId,
    );
    return barcodes.map(toCatalogBarcodeDto);
  }

  @Post('products/:productId/barcodes')
  @HttpCode(HttpStatus.CREATED)
  @UseGuards(JwtAuthGuard)
  async createBarcode(
    @CurrentUser() user: JwtAuthUser,
    @ContractUuidParam('productId', 'Product') productId: string,
    @ContractBody(CreateBarcodeRequestSchema) dto: CreateBarcodeRequest,
  ): Promise<CatalogBarcodeDto> {
    const barcode = await this.barcodes.create(
      this.requireContext(user),
      productId,
      dto.barcode,
    );
    return toCatalogBarcodeDto(barcode);
  }

  @Delete('products/:productId/barcodes/:barcodeId')
  @HttpCode(HttpStatus.NO_CONTENT)
  @UseGuards(JwtAuthGuard)
  async deleteBarcode(
    @CurrentUser() user: JwtAuthUser,
    @ContractUuidParam('productId', 'Product') productId: string,
    @ContractUuidParam('barcodeId', 'Barcode') barcodeId: string,
  ): Promise<void> {
    await this.barcodes.delete(this.requireContext(user), productId, barcodeId);
  }

  @Post('products/import')
  @HttpCode(HttpStatus.CREATED)
  @UseGuards(JwtAuthGuard)
  async importProducts(
    @CurrentUser() user: JwtAuthUser,
    @ContractBody(ImportProductsRequestSchema) dto: ImportProductsRequest,
  ): Promise<{ imported: number }> {
    const imported = await this.importUseCase.execute(
      this.requireContext(user),
      { csv: dto.csv },
    );
    return { imported };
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
