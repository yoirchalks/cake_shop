import { z } from 'zod';
import { Allergen, PanShape, Unit } from '@prisma/client';

const MAX_SHORT_TEXT = 120;
const MAX_LONG_TEXT = 4000;
const MAX_PRICE_NIS = 100_000;
const MAX_RECIPE_QUANTITY = 1_000_000;
const MAX_GRAMS_PER_CUP = 2000;
const MAX_PAN_CM = 100;
const MAX_FREEZER_CHANGE = 1000;

const shortText = z.string().trim().min(1).max(MAX_SHORT_TEXT);
const longText = z.string().trim().min(1).max(MAX_LONG_TEXT);
const optionalNote = z
  .string()
  .trim()
  .max(MAX_LONG_TEXT)
  .nullable()
  .transform((value) => value || null);
const allergenList = z.array(z.enum(Allergen)).transform((list) => [...new Set(list)]);
const idList = z.array(z.string().min(1)).transform((list) => [...new Set(list)]);

// Update schemas are built from the fields without defaults, so an omitted
// field is left unchanged instead of being reset to its default.
const productFields = {
  nameEn: shortText,
  nameHe: shortText,
  descriptionEn: longText,
  descriptionHe: longText,
  allergenOverride: z.boolean(),
  overrideAllergens: allergenList,
  allergenNoteEn: optionalNote,
  allergenNoteHe: optionalNote,
  fixedSize: shortText,
  priceNis: z.number().int().positive().max(MAX_PRICE_NIS),
  active: z.boolean(),
  featured: z.boolean(),
  // Omitted on create: the product goes into the "other" category.
  categoryId: z.string().min(1).optional(),
  tagIds: idList,
};

export const productInputSchema = z.object({
  ...productFields,
  allergenOverride: productFields.allergenOverride.default(false),
  overrideAllergens: productFields.overrideAllergens.default([]),
  allergenNoteEn: productFields.allergenNoteEn.default(null),
  allergenNoteHe: productFields.allergenNoteHe.default(null),
  active: productFields.active.default(true),
  featured: productFields.featured.default(false),
  tagIds: productFields.tagIds.default([]),
});

export const productUpdateSchema = z.object(productFields).partial();

export const productLabelInputSchema = z.object({ nameEn: shortText, nameHe: shortText });

const panCm = z.number().int().positive().max(MAX_PAN_CM);

// A round pan's length is its diameter, so it is taken from widthCm.
export const panSizeInputSchema = z
  .object({
    nameEn: shortText,
    nameHe: shortText,
    shape: z.enum(PanShape),
    widthCm: panCm,
    lengthCm: panCm.optional(),
    heightCm: panCm,
  })
  .refine((pan) => pan.shape !== 'rect' || pan.lengthCm !== undefined, { path: ['lengthCm'] })
  .transform((pan) => ({ ...pan, lengthCm: pan.shape === 'rect' ? (pan.lengthCm ?? pan.widthCm) : pan.widthCm }));

// The product's images in their new order; any left out are deleted.
export const productImagesSchema = z.object({
  imageUrls: z
    .array(z.string().min(1))
    .min(1)
    .refine((urls) => new Set(urls).size === urls.length, { message: 'Each image may appear only once' }),
});

export const productActiveSchema = z.object({ active: z.boolean() });

// Positive adds frozen cakes, negative takes them out.
export const freezerStockChangeSchema = z.object({
  change: z
    .number()
    .int()
    .min(-MAX_FREEZER_CHANGE)
    .max(MAX_FREEZER_CHANGE)
    .refine((change) => change !== 0, { message: 'Change must not be zero' }),
});

const ingredientFields = {
  nameEn: shortText,
  nameHe: shortText,
  gramsPerCup: z.number().positive().max(MAX_GRAMS_PER_CUP).nullable(),
  allergens: allergenList,
};

export const ingredientInputSchema = z.object({
  ...ingredientFields,
  gramsPerCup: ingredientFields.gramsPerCup.default(null),
  // Omitted on create: suggested from the ingredient's name.
  allergens: ingredientFields.allergens.optional(),
});

export const ingredientUpdateSchema = z.object(ingredientFields).partial();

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

const deliveryStreetFields = { nameEn: shortText, nameHe: shortText, active: z.boolean() };

export const deliveryStreetInputSchema = z.object({
  ...deliveryStreetFields,
  active: deliveryStreetFields.active.default(true),
});

export const deliveryStreetUpdateSchema = z.object(deliveryStreetFields).partial();

export type ProductInput = z.infer<typeof productInputSchema>;
export type ProductUpdateInput = z.infer<typeof productUpdateSchema>;
export type FreezerStockChangeInput = z.infer<typeof freezerStockChangeSchema>;
export type ProductImagesInput = z.infer<typeof productImagesSchema>;
export type ProductLabelInput = z.infer<typeof productLabelInputSchema>;
export type PanSizeInput = z.infer<typeof panSizeInputSchema>;
export type IngredientInput = z.infer<typeof ingredientInputSchema>;
export type IngredientUpdateInput = z.infer<typeof ingredientUpdateSchema>;
export type RecipeInput = z.infer<typeof recipeInputSchema>;
export type DeliveryStreetInput = z.infer<typeof deliveryStreetInputSchema>;
export type DeliveryStreetUpdateInput = z.infer<typeof deliveryStreetUpdateSchema>;
