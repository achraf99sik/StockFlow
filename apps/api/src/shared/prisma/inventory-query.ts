import type { Prisma } from '@prisma/types/client.js';
import type { PrismaService } from '@prisma/prisma.service.js';

export const stockBalanceWarehouseSelect = {
  code: true,
  name: true,
} as const;

const stockBalanceOrderBy: Prisma.StockBalanceOrderByWithRelationInput[] = [
  { warehouse: { name: 'asc' } },
  { product: { name: 'asc' } },
];

function stockBalancePaging(page: number, limit: number) {
  return { skip: (page - 1) * limit, take: limit };
}

function toPagedResult<TItem>(
  items: TItem[],
  total: number,
  page: number,
  limit: number,
) {
  return { items, total, page, limit };
}

export async function findStockBalancePage<
  TInclude extends Prisma.StockBalanceInclude,
  TItem,
>(
  prisma: PrismaService,
  options: {
    where: Prisma.StockBalanceWhereInput;
    include: TInclude;
    page: number;
    limit: number;
    map: (row: Prisma.StockBalanceGetPayload<{ include: TInclude }>) => TItem;
  },
) {
  const [rows, total] = await Promise.all([
    prisma.stockBalance.findMany({
      where: options.where,
      include: options.include,
      orderBy: stockBalanceOrderBy,
      ...stockBalancePaging(options.page, options.limit),
    }),
    prisma.stockBalance.count({ where: options.where }),
  ]);

  return toPagedResult(
    rows.map((row) =>
      options.map(row as Prisma.StockBalanceGetPayload<{ include: TInclude }>),
    ),
    total,
    options.page,
    options.limit,
  );
}
