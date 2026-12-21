// Mirrors the API's Allergen enum, in display order.
export const ALLERGENS = [
  'gluten',
  'eggs',
  'milk',
  'peanuts',
  'tree_nuts',
  'soy',
  'sesame',
  'fish',
  'crustaceans',
  'molluscs',
  'mustard',
  'celery',
  'lupin',
  'sulphites',
] as const;

export type Allergen = (typeof ALLERGENS)[number];

export function allergenKey(allergen: Allergen): string {
  return `ADMIN.ALLERGENS.NAMES.${allergen}`;
}
