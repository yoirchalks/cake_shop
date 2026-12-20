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

  it('rejects incompatible units for a matching ingredient', () => {
    expect(() => combineIngredientTotals([
      { ingredientId: 'egg', quantityPerCake: 2, unit: 'piece', cakeQuantity: 3 },
      { ingredientId: 'egg', quantityPerCake: 100, unit: 'g', cakeQuantity: 1 },
    ])).toThrow('Cannot combine incompatible units');
  });
});
