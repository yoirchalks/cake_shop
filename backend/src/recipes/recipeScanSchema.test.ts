import { describe, expect, it } from 'vitest';
import { parseScannedRecipe } from './recipeScanSchema.js';

describe('parseScannedRecipe', () => {
  it('trims names, rounds quantities and drops empty or non-positive amounts', () => {
    const recipe = parseScannedRecipe(
      JSON.stringify({
        ingredients: [
          { nameEn: ' sugar ', nameHe: ' סוכר ', quantity: 0.33333333, unit: 'cup' },
          { nameEn: 'salt', nameHe: 'מלח', quantity: 0, unit: null },
          { nameEn: ' ', nameHe: '', quantity: 1, unit: 'g' },
        ],
      }),
    );

    expect(recipe.ingredients).toEqual([
      { nameEn: 'sugar', nameHe: 'סוכר', quantity: 0.333, unit: 'cup' },
      { nameEn: 'salt', nameHe: 'מלח', quantity: null, unit: null },
    ]);
  });

  it('rejects units outside the recipe unit list', () => {
    expect(() =>
      parseScannedRecipe(
        JSON.stringify({
          ingredients: [{ nameEn: 'milk', nameHe: 'חלב', quantity: 1, unit: 'pint' }],
        }),
      ),
    ).toThrow();
  });
});
