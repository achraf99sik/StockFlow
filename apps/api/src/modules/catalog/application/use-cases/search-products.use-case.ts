import { Inject, Injectable } from '@nestjs/common';
import {
  CATALOG_REPOSITORY,
  type CatalogPage,
  type CatalogProductRecord,
  type CatalogRepositoryPort,
  type CatalogAvailability,
} from '@catalog/domain/ports/catalog.repository.port.js';
import {
  CatalogAuthorizer,
  type CatalogActorContext,
} from '@catalog/application/services/catalog-authorizer.js';

export interface SearchProductsInput {
  query?: string;
  categoryId?: string;
  availability: CatalogAvailability;
  page: number;
  limit: number;
}

@Injectable()
export class SearchProductsUseCase {
  constructor(
    @Inject(CATALOG_REPOSITORY)
    private readonly catalogRepository: Pick<
      CatalogRepositoryPort,
      'listProducts'
    >,
    private readonly authorizer: CatalogAuthorizer,
  ) {}

  async execute(
    context: CatalogActorContext,
    input: SearchProductsInput,
  ): Promise<CatalogPage<CatalogProductRecord>> {
    await this.authorizer.requirePermission(context, 'catalog.read');
    return this.catalogRepository.listProducts({
      organizationId: context.organizationId,
      query: input.query?.trim(),
      categoryId: input.categoryId,
      availability: input.availability,
      page: input.page,
      limit: input.limit,
    });
  }
}
