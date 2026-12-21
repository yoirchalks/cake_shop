export type MassUnit = 'g' | 'kg' | 'oz' | 'lb';
export type VolumeUnit = 'ml' | 'l' | 'tsp' | 'tbsp' | 'cup' | 'fl_oz';
export type IngredientUnit = MassUnit | VolumeUnit | 'piece';

// Spoon and cup sizes follow common Israeli kitchen measures (5 ml, 15 ml, 240 ml).
const BASE_CONVERSIONS: Record<IngredientUnit, { factor: number; unit: IngredientUnit }> = {
  g: { factor: 1, unit: 'g' },
  kg: { factor: 1000, unit: 'g' },
  oz: { factor: 28.349523125, unit: 'g' },
  lb: { factor: 453.59237, unit: 'g' },
  ml: { factor: 1, unit: 'ml' },
  l: { factor: 1000, unit: 'ml' },
  tsp: { factor: 5, unit: 'ml' },
  tbsp: { factor: 15, unit: 'ml' },
  cup: { factor: 240, unit: 'ml' },
  fl_oz: { factor: 29.5735295625, unit: 'ml' },
  piece: { factor: 1, unit: 'piece' },
};

export function toBaseUnit(quantity: number, unit: IngredientUnit): { quantity: number; unit: IngredientUnit } {
  const conversion = BASE_CONVERSIONS[unit];
  return { quantity: quantity * conversion.factor, unit: conversion.unit };
}

export function combineIngredientTotals(
  lines: Array<{
    ingredientId: string;
    quantityPerCake: number;
    unit: IngredientUnit;
    cakeQuantity: number;
    gramsPerCup?: number | null;
  }>,
): Array<{ ingredientId: string; quantity: number; unit: IngredientUnit }> {
  const totals = new Map<string, { ingredientId: string; quantity: number; unit: IngredientUnit }>();

  for (const line of lines) {
    const base = toBaseUnit(line.quantityPerCake * line.cakeQuantity, line.unit);
    const total =
      base.unit === 'ml' && line.gramsPerCup
        ? { quantity: (base.quantity / BASE_CONVERSIONS.cup.factor) * line.gramsPerCup, unit: 'g' as const }
        : base;

    const key = `${line.ingredientId}:${total.unit}`;
    const current = totals.get(key);
    totals.set(key, {
      ingredientId: line.ingredientId,
      quantity: (current?.quantity ?? 0) + total.quantity,
      unit: total.unit,
    });
  }

  return Array.from(totals.values());
}
