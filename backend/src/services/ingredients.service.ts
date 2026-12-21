import type { Ingredient } from '@prisma/client';
import { prisma } from '../lib/prisma.js';
import { HTTP_CONFLICT } from '../constants/http.js';
import { ApiError } from '../utils/apiError.js';
import { suggestAllergens } from '../domain/allergens.js';
import type { IngredientDto } from '../types/catalog.js';
import type { IngredientInput, IngredientUpdateInput } from '../vals/catalog.js';

function toIngredient(ingredient: Ingredient & { _count: { recipes: number } }): IngredientDto {
  return {
    id: ingredient.id,
    name: { en: ingredient.nameEn, he: ingredient.nameHe },
    gramsPerCup: ingredient.gramsPerCup === null ? null : Number(ingredient.gramsPerCup),
    allergens: ingredient.allergens,
    recipeCount: ingredient._count.recipes,
  };
}

const WITH_COUNT = { _count: { select: { recipes: true } } } as const;

export async function list(): Promise<IngredientDto[]> {
  const ingredients = await prisma.ingredient.findMany({ include: WITH_COUNT, orderBy: { nameEn: 'asc' } });
  return ingredients.map(toIngredient);
}

export async function create(input: IngredientInput): Promise<IngredientDto> {
  const allergens = input.allergens ?? suggestAllergens(input.nameEn, input.nameHe);
  return toIngredient(await prisma.ingredient.create({ data: { ...input, allergens }, include: WITH_COUNT }));
}

export async function update(id: string, input: IngredientUpdateInput): Promise<IngredientDto> {
  return toIngredient(await prisma.ingredient.update({ where: { id }, data: input, include: WITH_COUNT }));
}

export async function remove(id: string): Promise<void> {
  const inUse = await prisma.recipeIngredient.count({ where: { ingredientId: id } });
  if (inUse > 0) {
    throw new ApiError(HTTP_CONFLICT, 'INGREDIENT_IN_USE', 'Remove the ingredient from every recipe first');
  }
  await prisma.ingredient.delete({ where: { id } });
}
