import type { FulfillmentMethod } from '@prisma/client';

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
