import { prisma } from '../lib/prisma.js';
import { HTTP_BAD_REQUEST, HTTP_NOT_FOUND } from '../constants/http.js';
import { ApiError } from '../utils/apiError.js';
import type { RecipeLineDto } from '../types/catalog.js';
import type { RecipeInput } from '../vals/catalog.js';

async function assertProductExists(productId: string): Promise<void> {
  if (!(await prisma.cakeProduct.findUnique({ where: { id: productId }, select: { id: true } }))) {
    throw new ApiError(HTTP_NOT_FOUND, 'NOT_FOUND', 'Product not found');
  }
}

// Quantities are for one cake of the product's fixed size.
export async function get(productId: string): Promise<RecipeLineDto[]> {
  await assertProductExists(productId);
  const lines = await prisma.recipeIngredient.findMany({
    where: { productId },
    include: { ingredient: true },
    orderBy: { ingredient: { nameEn: 'asc' } },
  });
  return lines.map((line) => ({
    ingredientId: line.ingredientId,
    name: { en: line.ingredient.nameEn, he: line.ingredient.nameHe },
    quantity: Number(line.quantity),
    unit: line.unit,
  }));
}

export async function replace(productId: string, input: RecipeInput): Promise<RecipeLineDto[]> {
  await assertProductExists(productId);
  const ids = input.lines.map((line) => line.ingredientId);
  const found = await prisma.ingredient.count({ where: { id: { in: ids } } });
  if (found !== ids.length) {
    throw new ApiError(HTTP_BAD_REQUEST, 'INGREDIENT_NOT_FOUND', 'Unknown ingredient in recipe');
  }

  await prisma.$transaction([
    prisma.recipeIngredient.deleteMany({ where: { productId } }),
    prisma.recipeIngredient.createMany({ data: input.lines.map((line) => ({ ...line, productId })) }),
  ]);
  return get(productId);
}
