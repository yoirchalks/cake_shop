export type MassUnit = 'g' | 'kg';
export type VolumeUnit = 'ml' | 'l';
export type IngredientUnit = 'g' | 'kg' | 'ml' | 'l' | 'piece';

export function toBaseUnit(quantity: number, unit: IngredientUnit): { quantity: number; unit: IngredientUnit } {
  if (unit === 'kg') return { quantity: quantity * 1000, unit: 'g' };
  if (unit === 'l') return { quantity: quantity * 1000, unit: 'ml' };
  return { quantity, unit };
}

export function combineIngredientTotals(
  lines: Array<{ ingredientId: string; quantityPerCake: number; unit: IngredientUnit; cakeQuantity: number }>,
): Array<{ ingredientId: string; quantity: number; unit: IngredientUnit }> {
  const totals = new Map<string, { quantity: number; unit: IngredientUnit }>();

  for (const line of lines) {
    const scaled = line.quantityPerCake * line.cakeQuantity;
    const base = toBaseUnit(scaled, line.unit);
    const current = totals.get(line.ingredientId);
    if (!current) {
      totals.set(line.ingredientId, base);
      continue;
    }

    const compatible = current.unit === base.unit;
    if (!compatible) {
      throw new Error(`Cannot combine incompatible units for ingredient ${line.ingredientId}`);
    }
    totals.set(line.ingredientId, { quantity: current.quantity + base.quantity, unit: base.unit });
  }

  return Array.from(totals, ([ingredientId, total]) => ({ ingredientId, ...total }));
}
