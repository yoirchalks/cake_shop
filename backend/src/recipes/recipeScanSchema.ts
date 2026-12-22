import * as z from 'zod';
import type { IngredientUnit } from '../domain/units.js';

const units = [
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
] as const satisfies readonly IngredientUnit[];

export const scannedRecipeSchema = z.object({
  ingredients: z.array(
    z.object({
      nameHe: z.string(),
      nameEn: z.string(),
      quantity: z.number().nullable(),
      unit: z.enum(units).nullable(),
    }),
  ),
});

export type ScannedRecipe = z.infer<typeof scannedRecipeSchema>;

export const scannedRecipeJsonSchema = z.toJSONSchema(scannedRecipeSchema);

export function parseScannedRecipe(content: string): ScannedRecipe {
  const recipe = scannedRecipeSchema.parse(JSON.parse(content));
  return {
    ingredients: recipe.ingredients
      .map((ingredient) => ({
        nameEn: ingredient.nameEn.trim(),
        nameHe: ingredient.nameHe.trim(),
        quantity:
          ingredient.quantity !== null && ingredient.quantity > 0
            ? Math.round(ingredient.quantity * 1000) / 1000
            : null,
        unit: ingredient.unit,
      }))
      .filter((ingredient) => ingredient.nameEn || ingredient.nameHe),
  };
}

export const scanRecipeRequestSchema = z.object({
  imageBase64: z.string().min(1),
  mimeType: z.enum(['image/jpeg', 'image/png', 'image/webp']),
});
