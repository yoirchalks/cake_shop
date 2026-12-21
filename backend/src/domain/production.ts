import { combineIngredientTotals, type IngredientUnit } from './units.js';

export interface ProductionOrderItem {
  productId: string | null;
  nameEn: string;
  nameHe: string;
  quantity: number;
}

export interface ProductionRecipeLine {
  productId: string;
  ingredientId: string;
  quantity: number;
  unit: IngredientUnit;
  gramsPerCup: number | null;
}

export interface CakeCount {
  productId: string | null;
  nameEn: string;
  nameHe: string;
  quantity: number;
}

// Callers pass only eligible orders' items; no waste buffer is ever added.
export function buildProductionList(items: readonly ProductionOrderItem[], recipes: readonly ProductionRecipeLine[]) {
  const cakes = new Map<string, CakeCount>();
  for (const item of items) {
    const key = item.productId ?? `deleted:${item.nameEn}`;
    const current = cakes.get(key);
    cakes.set(key, { ...item, quantity: (current?.quantity ?? 0) + item.quantity });
  }

  const productsWithRecipe = new Set(recipes.map((line) => line.productId));
  const lines = [...cakes.values()].flatMap((cake) =>
    recipes
      .filter((line) => line.productId === cake.productId)
      .map((line) => ({
        ingredientId: line.ingredientId,
        quantityPerCake: line.quantity,
        unit: line.unit,
        cakeQuantity: cake.quantity,
        gramsPerCup: line.gramsPerCup,
      })),
  );

  return {
    cakes: [...cakes.values()],
    totals: combineIngredientTotals(lines),
    cakesWithoutRecipe: [...cakes.values()].filter((cake) => !cake.productId || !productsWithRecipe.has(cake.productId)),
  };
}
