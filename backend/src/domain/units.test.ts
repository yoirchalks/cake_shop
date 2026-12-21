import { describe, expect, it } from 'vitest';
import { combineIngredientTotals } from './units.js';

describe('ingredient totals', () => {
  it('converts kilograms and liters before combining', () => {
    const totals = combineIngredientTotals([
      { ingredientId: 'flour', quantityPerCake: 0.5, unit: 'kg', cakeQuantity: 2 },
      { ingredientId: 'flour', quantityPerCake: 250, unit: 'g', cakeQuantity: 2 },
      { ingredientId: 'milk', quantityPerCake: 0.25, unit: 'l', cakeQuantity: 4 },
    ]);

    expect(totals).toEqual([
      { ingredientId: 'flour', quantity: 1500, unit: 'g' },
      { ingredientId: 'milk', quantity: 1000, unit: 'ml' },
    ]);
  });

  it('converts kitchen and imperial measures before combining', () => {
    const totals = combineIngredientTotals([
      { ingredientId: 'sugar', quantityPerCake: 1, unit: 'lb', cakeQuantity: 1 },
      { ingredientId: 'sugar', quantityPerCake: 2, unit: 'oz', cakeQuantity: 2 },
      { ingredientId: 'oil', quantityPerCake: 1, unit: 'cup', cakeQuantity: 1 },
      { ingredientId: 'oil', quantityPerCake: 2, unit: 'tbsp', cakeQuantity: 1 },
      { ingredientId: 'oil', quantityPerCake: 3, unit: 'tsp', cakeQuantity: 1 },
      { ingredientId: 'milk', quantityPerCake: 2, unit: 'fl_oz', cakeQuantity: 1 },
    ]);

    expect(totals[0]).toEqual({ ingredientId: 'sugar', quantity: expect.closeTo(566.99, 2), unit: 'g' });
    expect(totals[1]).toEqual({ ingredientId: 'oil', quantity: 285, unit: 'ml' });
    expect(totals[2]).toEqual({ ingredientId: 'milk', quantity: expect.closeTo(59.15, 2), unit: 'ml' });
  });

  it('converts volume to grams when the ingredient has a density', () => {
    const totals = combineIngredientTotals([
      { ingredientId: 'flour', quantityPerCake: 2, unit: 'cup', cakeQuantity: 3, gramsPerCup: 120 },
      { ingredientId: 'flour', quantityPerCake: 2, unit: 'tbsp', cakeQuantity: 1, gramsPerCup: 120 },
      { ingredientId: 'flour', quantityPerCake: 0.25, unit: 'kg', cakeQuantity: 2, gramsPerCup: 120 },
    ]);

    expect(totals).toEqual([{ ingredientId: 'flour', quantity: 1235, unit: 'g' }]);
  });

  it('keeps units that cannot be converted as separate totals', () => {
    const totals = combineIngredientTotals([
      { ingredientId: 'flour', quantityPerCake: 1, unit: 'cup', cakeQuantity: 2 },
      { ingredientId: 'flour', quantityPerCake: 100, unit: 'g', cakeQuantity: 1 },
      { ingredientId: 'egg', quantityPerCake: 2, unit: 'piece', cakeQuantity: 3, gramsPerCup: 240 },
    ]);

    expect(totals).toEqual([
      { ingredientId: 'flour', quantity: 480, unit: 'ml' },
      { ingredientId: 'flour', quantity: 100, unit: 'g' },
      { ingredientId: 'egg', quantity: 6, unit: 'piece' },
    ]);
  });
});
