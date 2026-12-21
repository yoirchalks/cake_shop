import { prisma } from '../lib/prisma.js';
import { describeFriday, fridayToDbDate, type FridayDetails } from '../domain/friday.js';
import { PRODUCTION_ORDER_STATUSES } from '../domain/orderStatus.js';
import { buildProductionList } from '../domain/production.js';
import type { BilingualText } from '../types/common.js';
import type { IngredientUnit } from '../domain/units.js';

export interface ProductionListDto {
  friday: FridayDetails;
  orderCount: number;
  cakes: { productId: string | null; name: BilingualText; quantity: number }[];
  ingredients: { ingredientId: string; name: BilingualText; quantity: number; unit: IngredientUnit }[];
  cakesWithoutRecipe: { productId: string | null; name: BilingualText; quantity: number }[];
}

const CSV_HEADER = ['ingredient_en', 'ingredient_he', 'quantity', 'unit'];
const CSV_DECIMALS = 2;

// Recomputed on every request, so it always reflects current eligible orders.
export async function getProductionList(friday: string): Promise<ProductionListDto> {
  const orders = await prisma.order.findMany({
    where: {
      selectedFriday: fridayToDbDate(friday),
      paymentStatus: 'approved',
      status: { in: PRODUCTION_ORDER_STATUSES },
    },
    select: { items: { select: { productId: true, nameEn: true, nameHe: true, quantity: true } } },
  });
  const items = orders.flatMap((order) => order.items);
  const productIds = [...new Set(items.flatMap((item) => (item.productId ? [item.productId] : [])))];
  const recipeLines = await prisma.recipeIngredient.findMany({
    where: { productId: { in: productIds } },
    include: { ingredient: true },
  });

  const result = buildProductionList(
    items,
    recipeLines.map((line) => ({
      productId: line.productId,
      ingredientId: line.ingredientId,
      quantity: Number(line.quantity),
      unit: line.unit,
      gramsPerCup: line.ingredient.gramsPerCup === null ? null : Number(line.ingredient.gramsPerCup),
    })),
  );
  const ingredientsById = new Map(recipeLines.map((line) => [line.ingredientId, line.ingredient]));
  const cakeDto = (cake: (typeof result.cakes)[number]) => ({
    productId: cake.productId,
    name: { en: cake.nameEn, he: cake.nameHe },
    quantity: cake.quantity,
  });

  return {
    friday: describeFriday(friday),
    orderCount: orders.length,
    cakes: result.cakes.map(cakeDto),
    ingredients: result.totals.map((total) => {
      const ingredient = ingredientsById.get(total.ingredientId);
      return { ...total, name: { en: ingredient?.nameEn ?? '', he: ingredient?.nameHe ?? '' } };
    }),
    cakesWithoutRecipe: result.cakesWithoutRecipe.map(cakeDto),
  };
}

function csvCell(value: string): string {
  return /[",\n]/.test(value) ? `"${value.replace(/"/g, '""')}"` : value;
}

export function toCsv(list: ProductionListDto): string {
  const rows = list.ingredients.map((line) => [
    line.name.en,
    line.name.he,
    String(Number(line.quantity.toFixed(CSV_DECIMALS))),
    line.unit,
  ]);
  // BOM so Excel opens the Hebrew column as UTF-8.
  return `\uFEFF${[CSV_HEADER, ...rows].map((row) => row.map(csvCell).join(',')).join('\n')}\n`;
}
