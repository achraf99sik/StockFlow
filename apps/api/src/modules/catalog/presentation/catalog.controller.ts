import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Post,
  Put,
  Query,
  UnauthorizedException,
  UseGuards,
} from '@nestjs/common';
import { JwtAuthGuard } from '@auth-rbac/infrastructure/auth/jwt-auth.guard.js';
import { CurrentUser } from '@shared/http/current-user.decorator.js';
import type { JwtAuthUser } from '@shared/http/auth-request.types.js';
import { ManageCategoriesUseCase } from '@catalog/application/use-cases/manage-categories.use-case.js';
import { ManageProductsUseCase } from '@catalog/application/use-cases/manage-products.use-case.js';
import { ManageBarcodesUseCase } from '@catalog/application/use-cases/manage-barcodes.use-case.js';
import { SearchProductsUseCase } from '@catalog/application/use-cases/search-products.use-case.js';
import { ImportProductsUseCase } from '@catalog/application/use-cases/import-products.use-case.js';
import {
  CreateCategoryDto,
  UpdateCategoryDto,
} from './dtos/manage-categories.dto.js';
import {
  CreateProductDto,
  UpdateProductDto,
} from './dtos/manage-products.dto.js';
import { CreateBarcodeDto } from './dtos/manage-barcodes.dto.js';
import { SearchProductsDto } from './dtos/search-products.dto.js';
import { ImportProductsDto } from './dtos/import-products.dto.js';
import type {
  CatalogBarcodeDto,
  CatalogCategoryDto,
  CatalogProductDto,
  CatalogProductPageDto,
} from './dtos/catalog-response.dto.js';
import {
  toCatalogBarcodeDto,
  toCatalogCategoryDto,
  toCatalogProductDto,
  toCatalogProductPageDto,
} from './mappers/catalog-response.mapper.js';

@Controller('catalog')
export class CatalogController {
  constructor(
    private readonly categories: ManageCategoriesUseCase,
    private readonly products: ManageProductsUseCase,
    private readonly barcodes: ManageBarcodesUseCase,
    private readonly search: SearchProductsUseCase,
    private readonly importUseCase: ImportProductsUseCase,
  ) {}

  @Get('categories')
  @UseGuards(JwtAuthGuard)
  async listCategories(
    @CurrentUser() user: JwtAuthUser,
  ): Promise<CatalogCategoryDto[]> {
    const categories = await this.categories.list(this.requireContext(user));
    return categories.map(toCatalogCategoryDto);
  }

  @Post('categories')
  @HttpCode(HttpStatus.CREATED)
  @UseGuards(JwtAuthGuard)
  async createCategory(
    @CurrentUser() user: JwtAuthUser,
    @Body() dto: CreateCategoryDto,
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
    @Param('categoryId', ParseUUIDPipe) categoryId: string,
    @Body() dto: UpdateCategoryDto,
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
    @Param('categoryId', ParseUUIDPipe) categoryId: string,
  ): Promise<void> {
    await this.categories.archive(this.requireContext(user), categoryId);
  }

  @Get('products')
  @UseGuards(JwtAuthGuard)
  async searchProducts(
    @CurrentUser() user: JwtAuthUser,
    @Query() dto: SearchProductsDto,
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
    @Param('productId', ParseUUIDPipe) productId: string,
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
    @Body() dto: CreateProductDto,
  ): Promise<CatalogProductDto> {
    const product = await this.products.create(this.requireContext(user), {
      ...dto,
      reorderLevel:
        dto.reorderLevel === undefined ? undefined : String(dto.reorderLevel),
    });
    return toCatalogProductDto(product);
  }

  @Put('products/:productId')
  @UseGuards(JwtAuthGuard)
  async updateProduct(
    @CurrentUser() user: JwtAuthUser,
    @Param('productId', ParseUUIDPipe) productId: string,
    @Body() dto: UpdateProductDto,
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
    });
    return toCatalogProductDto(product);
  }

  @Delete('products/:productId')
  @HttpCode(HttpStatus.NO_CONTENT)
  @UseGuards(JwtAuthGuard)
  async archiveProduct(
    @CurrentUser() user: JwtAuthUser,
    @Param('productId', ParseUUIDPipe) productId: string,
  ): Promise<void> {
    await this.products.archive(this.requireContext(user), productId);
  }

  @Get('products/:productId/barcodes')
  @UseGuards(JwtAuthGuard)
  async listBarcodes(
    @CurrentUser() user: JwtAuthUser,
    @Param('productId', ParseUUIDPipe) productId: string,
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
    @Param('productId', ParseUUIDPipe) productId: string,
    @Body() dto: CreateBarcodeDto,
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
    @Param('productId', ParseUUIDPipe) productId: string,
    @Param('barcodeId', ParseUUIDPipe) barcodeId: string,
  ): Promise<void> {
    await this.barcodes.delete(this.requireContext(user), productId, barcodeId);
  }

  @Post('products/import')
  @HttpCode(HttpStatus.CREATED)
  @UseGuards(JwtAuthGuard)
  async importProducts(
    @CurrentUser() user: JwtAuthUser,
    @Body() dto: ImportProductsDto,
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
