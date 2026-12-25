import { describe, expect, it } from 'vitest';
import { computeOrderTotals, freezerPriceNis } from './pricing.js';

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

describe('freezer price', () => {
  it('takes 17% off, rounded to whole shekels', () => {
    expect(freezerPriceNis(185)).toBe(154);
    expect(freezerPriceNis(100)).toBe(83);
  });
});
