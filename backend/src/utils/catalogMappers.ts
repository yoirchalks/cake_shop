import type { CakeProduct, DeliveryStreet, Ingredient, PanSize, Prisma, ProductCategory, ProductTag } from '@prisma/client';
import { env } from '../config/env.js';
import { freezerPriceNis } from '../domain/pricing.js';
import { ALLERGEN_ORDER, deduceAllergens, effectiveAllergens } from '../domain/allergens.js';
import type { AdminProductDto, DeliveryStreetDto, PanSizeDto, ProductDto, ProductLabelDto } from '../types/catalog.js';

// Stored as a server path; prefixed so a frontend on another origin can load it.
export function publicImageUrl(imageUrl: string): string {
  return imageUrl.startsWith('/') ? `${env.PUBLIC_API_URL}${imageUrl}` : imageUrl;
}

export const PRODUCT_INCLUDE = {
  recipe: { include: { ingredient: true }, orderBy: { id: 'asc' } },
  category: true,
  tags: { orderBy: { nameEn: 'asc' } },
} satisfies Prisma.CakeProductInclude;

export type ProductWithRecipe = CakeProduct & {
  recipe: { ingredient: Ingredient }[];
  category: ProductCategory;
  tags: ProductTag[];
};

export function toProductLabel(label: ProductCategory | ProductTag): ProductLabelDto {
  return { id: label.id, name: { en: label.nameEn, he: label.nameHe } };
}

function recipeAllergens(product: ProductWithRecipe) {
  return deduceAllergens(product.recipe.map((line) => line.ingredient.allergens));
}

export function toProduct(product: ProductWithRecipe): ProductDto {
  const imageUrls = product.imageUrls.map(publicImageUrl);
  return {
    id: product.id,
    slug: product.slug,
    name: { en: product.nameEn, he: product.nameHe },
    description: { en: product.descriptionEn, he: product.descriptionHe },
    allergens: effectiveAllergens(product, recipeAllergens(product)),
    allergenNote:
      product.allergenNoteEn && product.allergenNoteHe
        ? { en: product.allergenNoteEn, he: product.allergenNoteHe }
        : null,
    imageUrl: imageUrls[0] ?? '',
    imageUrls,
    fixedSize: product.fixedSize,
    priceNis: product.priceNis,
    freezerPriceNis: freezerPriceNis(product.priceNis),
    freezerStock: product.freezerStock,
    featured: product.featured,
    category: toProductLabel(product.category),
    tags: product.tags.map(toProductLabel),
  };
}

export function toAdminProduct(product: ProductWithRecipe): AdminProductDto {
  const ingredients = product.recipe.map((line) => line.ingredient);
  return {
    ...toProduct(product),
    ingredients: {
      en: ingredients.map((ingredient) => ingredient.nameEn).join(', '),
      he: ingredients.map((ingredient) => ingredient.nameHe).join(', '),
    },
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

export function toPanSize(pan: PanSize): PanSizeDto {
  return {
    id: pan.id,
    name: { en: pan.nameEn, he: pan.nameHe },
    shape: pan.shape,
    widthCm: pan.widthCm,
    lengthCm: pan.lengthCm,
    heightCm: pan.heightCm,
    label: pan.label,
  };
}
