import type { Prisma } from '@prisma/types/client.js';

export interface ApplyStockBalanceDeltaInput {
  tx: Prisma.TransactionClient;
  organizationId: string;
  productId: string;
  warehouseId: string;
  delta: Prisma.Decimal;
  balanceNotFoundError: () => Error;
  insufficientStockError: (input: {
    requested: string;
    available: string;
  }) => Error;
}

export async function applyStockBalanceDelta(
  input: ApplyStockBalanceDeltaInput,
): Promise<Prisma.Decimal> {
  const {
    tx,
    organizationId,
    productId,
    warehouseId,
    delta,
    balanceNotFoundError,
    insufficientStockError,
  } = input;
  const balanceKey = {
    organizationId_productId_warehouseId: {
      organizationId,
      productId,
      warehouseId,
    },
  };

  if (delta.isPositive()) {
    return upsertBalance(tx, balanceKey, {
      organizationId,
      productId,
      warehouseId,
      delta,
    });
  }

  const absDelta = delta.abs();
  const updated = await tx.stockBalance.updateMany({
    where: {
      organizationId,
      productId,
      warehouseId,
      quantity: { gte: absDelta },
    },
    data: {
      quantity: { decrement: absDelta },
      version: { increment: 1 },
    },
  });
  if (updated.count === 1) {
    const balance = await tx.stockBalance.findUnique({
      where: balanceKey,
      select: { quantity: true },
    });
    if (!balance) throw balanceNotFoundError();
    return balance.quantity;
  }

  const organization = await tx.organization.findUnique({
    where: { id: organizationId },
    select: { allowNegativeStock: true },
  });
  if (!organization?.allowNegativeStock) {
    const current = await tx.stockBalance.findUnique({
      where: balanceKey,
      select: { quantity: true },
    });
    throw insufficientStockError({
      requested: delta.toString(),
      available: current?.quantity.toString() ?? '0',
    });
  }

  return upsertBalance(tx, balanceKey, {
    organizationId,
    productId,
    warehouseId,
    delta,
  });
}

async function upsertBalance(
  tx: Prisma.TransactionClient,
  where: {
    organizationId_productId_warehouseId: {
      organizationId: string;
      productId: string;
      warehouseId: string;
    };
  },
  input: {
    organizationId: string;
    productId: string;
    warehouseId: string;
    delta: Prisma.Decimal;
  },
): Promise<Prisma.Decimal> {
  const balance = await tx.stockBalance.upsert({
    where,
    create: {
      organizationId: input.organizationId,
      productId: input.productId,
      warehouseId: input.warehouseId,
      quantity: input.delta,
      version: 0,
    },
    update: {
      quantity: { increment: input.delta },
      version: { increment: 1 },
    },
    select: { quantity: true },
  });
  return balance.quantity;
}
