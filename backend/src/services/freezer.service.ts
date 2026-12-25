import type { Prisma } from '@prisma/client';
import { HTTP_CONFLICT } from '../constants/http.js';
import { prisma } from '../lib/prisma.js';
import { ApiError } from '../utils/apiError.js';

type Tx = Prisma.TransactionClient;

// Conditional on the stock, so two buyers can never take the same frozen cake.
export async function takeFromFreezer(tx: Tx, productId: string, quantity: number): Promise<void> {
  const taken = await tx.cakeProduct.updateMany({
    where: { id: productId, freezerStock: { gte: quantity } },
    data: { freezerStock: { decrement: quantity } },
  });
  if (taken.count !== 1) {
    throw new ApiError(HTTP_CONFLICT, 'FREEZER_SOLD_OUT', 'Not enough cakes are left in the freezer');
  }
}

async function returnToFreezer(tx: Tx, orderId: string): Promise<void> {
  const items = await tx.orderItem.findMany({ where: { orderId, fromFreezer: true, productId: { not: null } } });
  for (const item of items) {
    await tx.cakeProduct.update({
      where: { id: item.productId as string },
      data: { freezerStock: { increment: item.quantity } },
    });
  }
}

// The conditional update cancels the order at most once, so its frozen cakes go back exactly once.
export async function cancelOrder(
  orderId: string,
  where: Prisma.OrderWhereInput,
  data: Prisma.OrderUpdateManyMutationInput = {},
): Promise<number> {
  return prisma.$transaction(async (tx) => {
    const updated = await tx.order.updateMany({ where: { ...where, id: orderId }, data: { ...data, status: 'cancelled' } });
    if (updated.count === 1) await returnToFreezer(tx, orderId);
    return updated.count;
  });
}
