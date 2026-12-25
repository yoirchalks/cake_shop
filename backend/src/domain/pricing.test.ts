import { describe, expect, it } from 'vitest';
import { computeOrderTotals, salePriceNis } from './pricing.js';

describe('order totals', () => {
  const lines = [
    { unitPriceNis: 185, quantity: 2 },
    { unitPriceNis: 210, quantity: 1 },
  ];

  it('adds the delivery fee only for delivery', () => {
    expect(computeOrderTotals(lines, 'delivery', 30)).toEqual({ subtotalNis: 580, deliveryFeeNis: 30, totalNis: 610 });
    expect(computeOrderTotals(lines, 'pickup', 30)).toEqual({ subtotalNis: 580, deliveryFeeNis: 0, totalNis: 580 });
  });
});

describe('sale price', () => {
  it('takes 17% off freezer cakes, rounded to whole shekels', () => {
    expect(salePriceNis({ priceNis: 185, inFreezer: true })).toBe(154);
    expect(salePriceNis({ priceNis: 100, inFreezer: true })).toBe(83);
  });

  it('keeps the regular price for cakes outside the freezer', () => {
    expect(salePriceNis({ priceNis: 185, inFreezer: false })).toBe(185);
  });
});
