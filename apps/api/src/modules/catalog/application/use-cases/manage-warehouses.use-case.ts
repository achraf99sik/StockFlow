import { Inject, Injectable } from '@nestjs/common';
import {
  CATALOG_REPOSITORY,
  type CatalogRepositoryPort,
  type CatalogWarehouseRecord,
  type CatalogWarehouseStockRecord,
} from '@catalog/domain/ports/catalog.repository.port.js';
import {
  CatalogAuthorizer,
  type CatalogActorContext,
} from '@catalog/application/services/catalog-authorizer.js';
import {
  CatalogNotFoundError,
  CatalogValidationError,
} from '@catalog/domain/errors/catalog-domain.errors.js';

interface CreateWarehouseInput {
  code: string;
  name: string;
  description?: string;
}

interface UpdateWarehouseInput {
  warehouseId: string;
  code?: string;
  name?: string;
  description?: string;
}

@Injectable()
export class ManageWarehousesUseCase {
  constructor(
    @Inject(CATALOG_REPOSITORY)
    private readonly catalogRepository: Pick<
      CatalogRepositoryPort,
      | 'createWarehouse'
      | 'findWarehouseById'
      | 'findActiveWarehouseById'
      | 'listWarehouses'
      | 'updateWarehouse'
      | 'archiveWarehouse'
      | 'listWarehouseStock'
    >,
    private readonly authorizer: CatalogAuthorizer,
  ) {}

  async list(
    context: CatalogActorContext,
  ): Promise<CatalogWarehouseRecord[]> {
    await this.authorizer.requirePermission(context, 'catalog.read');
    return this.catalogRepository.listWarehouses(context.organizationId);
  }

  async create(
    context: CatalogActorContext,
    input: CreateWarehouseInput,
  ): Promise<CatalogWarehouseRecord> {
    await this.authorizer.requirePermission(context, 'catalog.write');
    const code = input.code.trim();
    const name = input.name.trim();
    if (!code) {
      throw new CatalogValidationError(
        'Warehouse code is required.',
        { field: 'code' },
        'CATALOG_WAREHOUSE_CODE_REQUIRED',
      );
    }
    if (!name) {
      throw new CatalogValidationError(
        'Warehouse name is required.',
        { field: 'name' },
        'CATALOG_WAREHOUSE_NAME_REQUIRED',
      );
    }
    return this.catalogRepository.createWarehouse({
      organizationId: context.organizationId,
      code,
      name,
      description: input.description?.trim(),
    });
  }

  async find(
    context: CatalogActorContext,
    warehouseId: string,
  ): Promise<CatalogWarehouseRecord> {
    await this.authorizer.requirePermission(context, 'catalog.read');
    const warehouse = await this.catalogRepository.findWarehouseById(
      context.organizationId,
      warehouseId,
    );
    if (!warehouse) {
      throw new CatalogNotFoundError('Warehouse');
    }
    return warehouse;
  }

  async update(
    context: CatalogActorContext,
    input: UpdateWarehouseInput,
  ): Promise<CatalogWarehouseRecord> {
    await this.authorizer.requirePermission(context, 'catalog.write');
    await this.requireWarehouse(context, input.warehouseId);
    const code = input.code?.trim();
    const name = input.name?.trim();
    if (input.code !== undefined && !code) {
      throw new CatalogValidationError(
        'Warehouse code cannot be empty.',
        { field: 'code' },
        'CATALOG_WAREHOUSE_CODE_REQUIRED',
      );
    }
    if (input.name !== undefined && !name) {
      throw new CatalogValidationError(
        'Warehouse name cannot be empty.',
        { field: 'name' },
        'CATALOG_WAREHOUSE_NAME_REQUIRED',
      );
    }
    return this.catalogRepository.updateWarehouse({
      organizationId: context.organizationId,
      warehouseId: input.warehouseId,
      code,
      name,
      description: input.description?.trim(),
    });
  }

  async archive(
    context: CatalogActorContext,
    warehouseId: string,
  ): Promise<void> {
    await this.authorizer.requirePermission(context, 'catalog.write');
    await this.requireWarehouse(context, warehouseId);
    await this.catalogRepository.archiveWarehouse(
      context.organizationId,
      warehouseId,
    );
  }

  async listStock(
    context: CatalogActorContext,
    warehouseId: string,
  ): Promise<CatalogWarehouseStockRecord[]> {
    await this.authorizer.requirePermission(context, 'catalog.read');
    await this.requireWarehouse(context, warehouseId);
    return this.catalogRepository.listWarehouseStock(
      context.organizationId,
      warehouseId,
    );
  }

  async requireActive(
    context: CatalogActorContext,
    warehouseId: string,
  ): Promise<CatalogWarehouseRecord> {
    const warehouse = await this.catalogRepository.findActiveWarehouseById(
      context.organizationId,
      warehouseId,
    );
    if (!warehouse) {
      throw new CatalogNotFoundError('Active warehouse');
    }
    return warehouse;
  }

  private async requireWarehouse(
    context: CatalogActorContext,
    warehouseId: string,
  ): Promise<void> {
    const warehouse = await this.catalogRepository.findWarehouseById(
      context.organizationId,
      warehouseId,
    );
    if (!warehouse) {
      throw new CatalogNotFoundError('Warehouse');
    }
  }
}