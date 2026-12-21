import { z } from 'zod';
import { Allergen, Unit } from '@prisma/client';

const MAX_SHORT_TEXT = 120;
const MAX_LONG_TEXT = 4000;
const MAX_PRICE_NIS = 100_000;
const MAX_RECIPE_QUANTITY = 1_000_000;
const MAX_GRAMS_PER_CUP = 2000;

const shortText = z.string().trim().min(1).max(MAX_SHORT_TEXT);
const longText = z.string().trim().min(1).max(MAX_LONG_TEXT);
const optionalNote = z
  .string()
  .trim()
  .max(MAX_LONG_TEXT)
  .nullable()
  .transform((value) => value || null);
const allergenList = z.array(z.enum(Allergen)).transform((list) => [...new Set(list)]);

export const productInputSchema = z.object({
  nameEn: shortText,
  nameHe: shortText,
  descriptionEn: longText,
  descriptionHe: longText,
  allergenOverride: z.boolean().default(false),
  overrideAllergens: allergenList.default([]),
  allergenNoteEn: optionalNote.default(null),
  allergenNoteHe: optionalNote.default(null),
  fixedSize: shortText,
  priceNis: z.number().int().positive().max(MAX_PRICE_NIS),
  active: z.boolean().default(true),
});

export const productUpdateSchema = productInputSchema.partial();

export const productActiveSchema = z.object({ active: z.boolean() });

export const ingredientInputSchema = z.object({
  nameEn: shortText,
  nameHe: shortText,
  gramsPerCup: z.number().positive().max(MAX_GRAMS_PER_CUP).nullable().default(null),
  // Omitted on create: suggested from the ingredient's name.
  allergens: allergenList.optional(),
});

export const ingredientUpdateSchema = ingredientInputSchema.partial();

export const recipeInputSchema = z.object({
  lines: z
    .array(
      z.object({
        ingredientId: z.string().min(1),
        quantity: z.number().positive().max(MAX_RECIPE_QUANTITY),
        unit: z.enum(Unit),
      }),
    )
    .refine((lines) => new Set(lines.map((line) => line.ingredientId)).size === lines.length, {
      message: 'Each ingredient may appear only once',
    }),
});

export const deliveryStreetInputSchema = z.object({
  nameEn: shortText,
  nameHe: shortText,
  active: z.boolean().default(true),
});

export const deliveryStreetUpdateSchema = deliveryStreetInputSchema.partial();

export type ProductInput = z.infer<typeof productInputSchema>;
export type ProductUpdateInput = z.infer<typeof productUpdateSchema>;
export type IngredientInput = z.infer<typeof ingredientInputSchema>;
export type IngredientUpdateInput = z.infer<typeof ingredientUpdateSchema>;
export type RecipeInput = z.infer<typeof recipeInputSchema>;
export type DeliveryStreetInput = z.infer<typeof deliveryStreetInputSchema>;
export type DeliveryStreetUpdateInput = z.infer<typeof deliveryStreetUpdateSchema>;
