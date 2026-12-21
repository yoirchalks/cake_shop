// Mirrors the API's Unit enum.
export const INGREDIENT_UNITS = [
  'g',
  'kg',
  'oz',
  'lb',
  'ml',
  'l',
  'tsp',
  'tbsp',
  'cup',
  'fl_oz',
  'piece',
] as const;

export type IngredientUnit = (typeof INGREDIENT_UNITS)[number];

// Spoon and cup sizes follow common Israeli kitchen measures, as the API does.
export const CUP_ML = 240;

export const ML_PER_VOLUME_UNIT: Partial<Record<IngredientUnit, number>> = {
  ml: 1,
  l: 1000,
  tsp: 5,
  tbsp: 15,
  cup: CUP_ML,
  fl_oz: 29.5735295625,
};

export const VOLUME_UNITS = INGREDIENT_UNITS.filter(
  (unit) => ML_PER_VOLUME_UNIT[unit] !== undefined,
);

export function unitKey(unit: IngredientUnit): string {
  return `ADMIN.RECIPES.UNITS.${unit}`;
}

export function gramsFor(quantity: number, unit: IngredientUnit, gramsPerCup: number | null) {
  const mlPerUnit = ML_PER_VOLUME_UNIT[unit];
  return mlPerUnit && gramsPerCup
    ? Math.round(((quantity * mlPerUnit) / CUP_ML) * gramsPerCup)
    : null;
}
