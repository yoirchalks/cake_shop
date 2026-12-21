import type { CakeProduct, DeliveryStreet, Ingredient, Prisma } from '@prisma/client';
import { env } from '../config/env.js';
import { ALLERGEN_ORDER, deduceAllergens, effectiveAllergens } from '../domain/allergens.js';
import type { AdminProductDto, DeliveryStreetDto, ProductDto } from '../types/catalog.js';

// Stored as a server path; prefixed so a frontend on another origin can load it.
export function publicImageUrl(imageUrl: string): string {
  return imageUrl.startsWith('/') ? `${env.PUBLIC_API_URL}${imageUrl}` : imageUrl;
}

export const PRODUCT_INCLUDE = {
  recipe: { include: { ingredient: true }, orderBy: { id: 'asc' } },
} satisfies Prisma.CakeProductInclude;

export type ProductWithRecipe = CakeProduct & { recipe: { ingredient: Ingredient }[] };

function recipeAllergens(product: ProductWithRecipe) {
  return deduceAllergens(product.recipe.map((line) => line.ingredient.allergens));
}

export function toProduct(product: ProductWithRecipe): ProductDto {
  const ingredients = product.recipe.map((line) => line.ingredient);
  return {
    id: product.id,
    slug: product.slug,
    name: { en: product.nameEn, he: product.nameHe },
    description: { en: product.descriptionEn, he: product.descriptionHe },
    ingredients: {
      en: ingredients.map((ingredient) => ingredient.nameEn).join(', '),
      he: ingredients.map((ingredient) => ingredient.nameHe).join(', '),
    },
    allergens: effectiveAllergens(product, recipeAllergens(product)),
    allergenNote:
      product.allergenNoteEn && product.allergenNoteHe
        ? { en: product.allergenNoteEn, he: product.allergenNoteHe }
        : null,
    imageUrl: publicImageUrl(product.imageUrl),
    fixedSize: product.fixedSize,
    priceNis: product.priceNis,
  };
}

export function toAdminProduct(product: ProductWithRecipe): AdminProductDto {
  return {
    ...toProduct(product),
    active: product.active,
    deducedAllergens: recipeAllergens(product),
    allergenOverride: product.allergenOverride,
    overrideAllergens: ALLERGEN_ORDER.filter((allergen) => product.overrideAllergens.includes(allergen)),
    createdAt: product.createdAt.toISOString(),
    updatedAt: product.updatedAt.toISOString(),
  };
}

export function toDeliveryStreet(street: DeliveryStreet): DeliveryStreetDto {
  return { id: street.id, name: { en: street.nameEn, he: street.nameHe }, active: street.active };
}
