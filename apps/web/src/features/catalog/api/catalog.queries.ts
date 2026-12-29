import {
  apiContract,
  type ApiBodyOf,
  type ApiQueryOf,
  type ApiResponseOf,
  type InferSchema,
  type CatalogBarcodeSchema,
  type CatalogCategorySchema,
  type CatalogProductPageSchema,
  type CatalogProductSchema,
  type CatalogWarehouseSchema,
  type CatalogWarehouseStockSchema,
  type ProductUnitSchema,
} from '@stockflow/contracts';
import {
  queryOptions,
  useMutation,
  useQueryClient,
} from '@tanstack/react-query';
import { api } from '@shared/api/index.js';

export type CatalogBarcode = InferSchema<typeof CatalogBarcodeSchema>;
export type CatalogCategory = InferSchema<typeof CatalogCategorySchema>;
export type CatalogProductPage = InferSchema<typeof CatalogProductPageSchema>;
export type CatalogProduct = InferSchema<typeof CatalogProductSchema>;
export type CatalogWarehouse = InferSchema<typeof CatalogWarehouseSchema>;
export type CatalogWarehouseStock = InferSchema<
  typeof CatalogWarehouseStockSchema
>;
export type ProductUnit = InferSchema<typeof ProductUnitSchema>;

export type ProductSearchQuery = ApiQueryOf<
  typeof apiContract.catalog.searchProducts
>;
export type CreateCategoryBody = ApiBodyOf<
  typeof apiContract.catalog.createCategory
>;
export type UpdateCategoryBody = ApiBodyOf<
  typeof apiContract.catalog.updateCategory
>;
export type CreateWarehouseBody = ApiBodyOf<
  typeof apiContract.catalog.createWarehouse
>;
export type UpdateWarehouseBody = ApiBodyOf<
  typeof apiContract.catalog.updateWarehouse
>;
export type CreateProductBody = ApiBodyOf<
  typeof apiContract.catalog.createProduct
>;
export type UpdateProductBody = ApiBodyOf<
  typeof apiContract.catalog.updateProduct
>;
export type CreateBarcodeBody = ApiBodyOf<
  typeof apiContract.catalog.createBarcode
>;
export type ImportProductsBody = ApiBodyOf<
  typeof apiContract.catalog.importProducts
>;
export type ImportProductsResult = ApiResponseOf<
  typeof apiContract.catalog.importProducts
>;

export const catalogKeys = {
  all: ['catalog'] as const,
  categories: () => [...catalogKeys.all, 'categories'] as const,
  warehouses: () => [...catalogKeys.all, 'warehouses'] as const,
  warehouse: (warehouseId: string) =>
    [...catalogKeys.all, 'warehouse', warehouseId] as const,
  warehouseStockAll: () => [...catalogKeys.all, 'warehouse-stock'] as const,
  warehouseStock: (warehouseId: string) =>
    [...catalogKeys.warehouseStockAll(), warehouseId] as const,
  products: () => [...catalogKeys.all, 'products'] as const,
  productList: (filters: ProductSearchQuery) =>
    [...catalogKeys.products(), 'list', filters] as const,
  productLists: () => [...catalogKeys.products(), 'list'] as const,
  product: (productId: string) =>
    [...catalogKeys.all, 'product', productId] as const,
  barcodes: (productId: string) =>
    [...catalogKeys.product(productId), 'barcodes'] as const,
};

export const categoriesQueryOptions = () =>
  queryOptions({
    queryKey: catalogKeys.categories(),
    queryFn: ({ signal }) =>
      api.request(apiContract.catalog.listCategories, { signal }),
  });

export const warehousesQueryOptions = () =>
  queryOptions({
    queryKey: catalogKeys.warehouses(),
    queryFn: ({ signal }) =>
      api.request(apiContract.catalog.listWarehouses, { signal }),
  });

export const warehouseQueryOptions = (warehouseId: string) =>
  queryOptions({
    queryKey: catalogKeys.warehouse(warehouseId),
    queryFn: ({ signal }) =>
      api.request(apiContract.catalog.findWarehouse, {
        params: { warehouseId },
        signal,
      }),
  });

export const warehouseStockQueryOptions = (warehouseId: string) =>
  queryOptions({
    queryKey: catalogKeys.warehouseStock(warehouseId),
    queryFn: ({ signal }) =>
      api.request(apiContract.catalog.listWarehouseStock, {
        params: { warehouseId },
        signal,
      }),
  });

export const productsQueryOptions = (filters: ProductSearchQuery = {}) =>
  queryOptions({
    queryKey: catalogKeys.productList(filters),
    queryFn: ({ signal }) =>
      api.request(apiContract.catalog.searchProducts, {
        query: filters,
        signal,
      }),
  });

export const productQueryOptions = (productId: string) =>
  queryOptions({
    queryKey: catalogKeys.product(productId),
    queryFn: ({ signal }) =>
      api.request(apiContract.catalog.findProduct, {
        params: { productId },
        signal,
      }),
  });

export const barcodesQueryOptions = (productId: string) =>
  queryOptions({
    queryKey: catalogKeys.barcodes(productId),
    queryFn: ({ signal }) =>
      api.request(apiContract.catalog.listBarcodes, {
        params: { productId },
        signal,
      }),
  });

function invalidateProductLists(
  queryClient: ReturnType<typeof useQueryClient>,
): Promise<unknown> {
  return queryClient.invalidateQueries({
    queryKey: catalogKeys.productLists(),
  });
}

function invalidateWarehouseStock(
  queryClient: ReturnType<typeof useQueryClient>,
): Promise<unknown> {
  return queryClient.invalidateQueries({
    queryKey: catalogKeys.warehouseStockAll(),
  });
}

export function useCreateCategoryMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (body: CreateCategoryBody) =>
      api.request(apiContract.catalog.createCategory, { body }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: catalogKeys.categories(),
      });
    },
  });
}

export function useUpdateCategoryMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      categoryId,
      body,
    }: {
      categoryId: string;
      body: UpdateCategoryBody;
    }) =>
      api.request(apiContract.catalog.updateCategory, {
        params: { categoryId },
        body,
      }),
    onSuccess: async (category) => {
      await queryClient.invalidateQueries({
        queryKey: catalogKeys.categories(),
      });
      queryClient.setQueryData(
        catalogKeys.categories(),
        (current: CatalogCategory[] | undefined) =>
          current?.map((item) =>
            item.id === category.id ? category : item,
          ),
      );
    },
  });
}

export function useArchiveCategoryMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ categoryId }: { categoryId: string }) =>
      api.request(apiContract.catalog.archiveCategory, {
        params: { categoryId },
      }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: catalogKeys.categories(),
      });
    },
  });
}

export function useCreateWarehouseMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (body: CreateWarehouseBody) =>
      api.request(apiContract.catalog.createWarehouse, { body }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: catalogKeys.warehouses(),
      });
    },
  });
}

export function useUpdateWarehouseMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      warehouseId,
      body,
    }: {
      warehouseId: string;
      body: UpdateWarehouseBody;
    }) =>
      api.request(apiContract.catalog.updateWarehouse, {
        params: { warehouseId },
        body,
      }),
    onSuccess: async (warehouse) => {
      queryClient.setQueryData(
        catalogKeys.warehouse(warehouse.id),
        warehouse,
      );
      await queryClient.invalidateQueries({
        queryKey: catalogKeys.warehouses(),
      });
    },
  });
}

export function useArchiveWarehouseMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ warehouseId }: { warehouseId: string }) =>
      api.request(apiContract.catalog.archiveWarehouse, {
        params: { warehouseId },
      }),
    onSuccess: async (_result, { warehouseId }) => {
      queryClient.removeQueries({
        queryKey: catalogKeys.warehouse(warehouseId),
      });
      queryClient.removeQueries({
        queryKey: catalogKeys.warehouseStock(warehouseId),
      });
      await queryClient.invalidateQueries({
        queryKey: catalogKeys.warehouses(),
      });
    },
  });
}

export function useCreateProductMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (body: CreateProductBody) =>
      api.request(apiContract.catalog.createProduct, { body }),
    onSuccess: async (product) => {
      queryClient.setQueryData(catalogKeys.product(product.id), product);
      await invalidateProductLists(queryClient);
    },
  });
}

export function useUpdateProductMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      productId,
      body,
    }: {
      productId: string;
      body: UpdateProductBody;
    }) =>
      api.request(apiContract.catalog.updateProduct, {
        params: { productId },
        body,
      }),
    onSuccess: async (product) => {
      queryClient.setQueryData(catalogKeys.product(product.id), product);
      await Promise.all([
        invalidateProductLists(queryClient),
        invalidateWarehouseStock(queryClient),
      ]);
    },
  });
}

export function useArchiveProductMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ productId }: { productId: string }) =>
      api.request(apiContract.catalog.archiveProduct, {
        params: { productId },
      }),
    onSuccess: async (_result, { productId }) => {
      queryClient.removeQueries({
        queryKey: catalogKeys.product(productId),
      });
      await Promise.all([
        invalidateProductLists(queryClient),
        invalidateWarehouseStock(queryClient),
      ]);
    },
  });
}

export function useCreateBarcodeMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      productId,
      body,
    }: {
      productId: string;
      body: CreateBarcodeBody;
    }) =>
      api.request(apiContract.catalog.createBarcode, {
        params: { productId },
        body,
      }),
    onSuccess: async (_barcode, { productId }) => {
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: catalogKeys.barcodes(productId),
        }),
        queryClient.invalidateQueries({
          queryKey: catalogKeys.product(productId),
        }),
        invalidateProductLists(queryClient),
      ]);
    },
  });
}

export function useDeleteBarcodeMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      productId,
      barcodeId,
    }: {
      productId: string;
      barcodeId: string;
    }) =>
      api.request(apiContract.catalog.deleteBarcode, {
        params: { productId, barcodeId },
      }),
    onSuccess: async (_result, { productId }) => {
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: catalogKeys.barcodes(productId),
        }),
        queryClient.invalidateQueries({
          queryKey: catalogKeys.product(productId),
        }),
        invalidateProductLists(queryClient),
      ]);
    },
  });
}

export function useImportProductsMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (body: ImportProductsBody) =>
      api.request(apiContract.catalog.importProducts, { body }),
    onSuccess: async () => {
      await Promise.all([
        invalidateProductLists(queryClient),
        queryClient.invalidateQueries({
          queryKey: catalogKeys.categories(),
        }),
      ]);
    },
  });
}
