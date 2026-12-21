import { describe, expect, it } from 'vitest';
import { deduceAllergens, effectiveAllergens, suggestAllergens } from './allergens.js';

describe('allergen suggestions', () => {
  it('suggests allergens from English and Hebrew names', () => {
    expect(suggestAllergens('All-purpose flour', 'קמח לבן')).toEqual(['gluten']);
    expect(suggestAllergens('Unsalted butter')).toEqual(['milk']);
    expect(suggestAllergens('', 'ביצים')).toEqual(['eggs']);
    expect(suggestAllergens('Hazelnut praline')).toEqual(['tree_nuts']);
    expect(suggestAllergens('Tahini')).toEqual(['sesame']);
  });

  it('ignores look-alike words', () => {
    expect(suggestAllergens('Coconut milk')).toEqual([]);
    expect(suggestAllergens('Ground nutmeg')).toEqual([]);
    expect(suggestAllergens('Cocoa butter')).toEqual([]);
    expect(suggestAllergens('Peanut butter')).toEqual(['peanuts']);
    expect(suggestAllergens('Gluten-free flour mix')).toEqual([]);
  });
});

describe('product allergens', () => {
  it('combines recipe ingredient allergens once, in a fixed order', () => {
    expect(deduceAllergens([['milk'], ['gluten', 'eggs'], ['milk'], []])).toEqual(['gluten', 'eggs', 'milk']);
  });

  it('uses the override list only when override is on', () => {
    expect(effectiveAllergens({ allergenOverride: false, overrideAllergens: ['peanuts'] }, ['milk'])).toEqual(['milk']);
    expect(effectiveAllergens({ allergenOverride: true, overrideAllergens: ['tree_nuts', 'milk'] }, ['milk', 'eggs'])).toEqual([
      'milk',
      'tree_nuts',
    ]);
    expect(effectiveAllergens({ allergenOverride: true, overrideAllergens: [] }, ['milk'])).toEqual([]);
  });
});
