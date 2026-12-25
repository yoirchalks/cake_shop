import { describe, expect, it } from 'vitest';
import {
  deliveryStreetUpdateSchema,
  ingredientInputSchema,
  ingredientUpdateSchema,
  productInputSchema,
  productUpdateSchema,
} from './catalog.js';

describe('catalog update schemas', () => {
  it('leave omitted fields out instead of resetting them to defaults', () => {
    expect(ingredientUpdateSchema.parse({ allergens: ['milk'] })).toEqual({ allergens: ['milk'] });
    expect(productUpdateSchema.parse({ allergenOverride: true })).toEqual({ allergenOverride: true });
    expect(deliveryStreetUpdateSchema.parse({ nameEn: 'Main' })).toEqual({ nameEn: 'Main' });
  });

  it('still apply defaults on create', () => {
    expect(ingredientInputSchema.parse({ nameEn: 'Sugar', nameHe: 'סוכר' })).toEqual({
      nameEn: 'Sugar',
      nameHe: 'סוכר',
      gramsPerCup: null,
    });
    const product = productInputSchema.parse({
      nameEn: 'Cake',
      nameHe: 'עוגה',
      descriptionEn: 'd',
      descriptionHe: 'ד',
      fixedSize: 'Ø24×6 cm',
      priceNis: 100,
    });
    expect(product).toMatchObject({ active: true, featured: false, inFreezer: false, allergenOverride: false, overrideAllergens: [], allergenNoteEn: null });
    expect(product).not.toHaveProperty('categoryId');
    expect(product.tagIds).toEqual([]);
  });

  it('removes duplicate allergens and empty notes', () => {
    expect(productUpdateSchema.parse({ overrideAllergens: ['milk', 'milk'], allergenNoteEn: '  ' })).toEqual({
      overrideAllergens: ['milk'],
      allergenNoteEn: null,
    });
  });

  it('removes duplicate tags and leaves omitted tags unchanged on update', () => {
    expect(productUpdateSchema.parse({ tagIds: ['t1', 't1', 't2'] })).toEqual({ tagIds: ['t1', 't2'] });
    expect(productUpdateSchema.parse({ categoryId: 'desserts' })).toEqual({ categoryId: 'desserts' });
  });
});
