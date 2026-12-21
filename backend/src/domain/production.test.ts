import { describe, expect, it } from 'vitest';
import { buildProductionList } from './production.js';

describe('production list', () => {
  it('multiplies recipes by ordered cakes and combines across products', () => {
    const result = buildProductionList(
      [
        { productId: 'choc', nameEn: 'Chocolate', nameHe: 'שוקולד', quantity: 2 },
        { productId: 'choc', nameEn: 'Chocolate', nameHe: 'שוקולד', quantity: 1 },
        { productId: 'vanilla', nameEn: 'Vanilla', nameHe: 'וניל', quantity: 1 },
      ],
      [
        { productId: 'choc', ingredientId: 'flour', quantity: 0.2, unit: 'kg', gramsPerCup: null },
        { productId: 'vanilla', ingredientId: 'flour', quantity: 150, unit: 'g', gramsPerCup: null },
        { productId: 'vanilla', ingredientId: 'egg', quantity: 3, unit: 'piece', gramsPerCup: null },
      ],
    );

    expect(result.cakes.map((cake) => [cake.productId, cake.quantity])).toEqual([
      ['choc', 3],
      ['vanilla', 1],
    ]);
    expect(result.totals).toEqual([
      { ingredientId: 'flour', quantity: expect.closeTo(750, 6), unit: 'g' },
      { ingredientId: 'egg', quantity: 3, unit: 'piece' },
    ]);
    expect(result.cakesWithoutRecipe).toEqual([]);
  });

  it('reports cakes that have no recipe instead of silently skipping them', () => {
    const result = buildProductionList(
      [
        { productId: 'new', nameEn: 'New', nameHe: 'חדש', quantity: 2 },
        { productId: null, nameEn: 'Removed', nameHe: 'הוסר', quantity: 1 },
      ],
      [],
    );
    expect(result.totals).toEqual([]);
    expect(result.cakesWithoutRecipe.map((cake) => cake.nameEn)).toEqual(['New', 'Removed']);
  });
});
