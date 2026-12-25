import type { FulfillmentMethod } from '@prisma/client';

export const FREEZER_DISCOUNT_PERCENT = 17;

// Rounded to whole shekels, like every stored price.
export function salePriceNis(product: { priceNis: number; inFreezer: boolean }): number {
  return product.inFreezer ? Math.round((product.priceNis * (100 - FREEZER_DISCOUNT_PERCENT)) / 100) : product.priceNis;
}

export interface PricedLine {
  unitPriceNis: number;
  quantity: number;
}

export interface OrderTotals {
  subtotalNis: number;
  deliveryFeeNis: number;
  totalNis: number;
}

export function computeOrderTotals(lines: readonly PricedLine[], method: FulfillmentMethod, deliveryFeeNis: number): OrderTotals {
  const subtotalNis = lines.reduce((sum, line) => sum + line.unitPriceNis * line.quantity, 0);
  const fee = method === 'delivery' ? deliveryFeeNis : 0;
  return { subtotalNis, deliveryFeeNis: fee, totalNis: subtotalNis + fee };
}
