import type { CakeProduct, DeliveryStreet } from '@prisma/client';
import { env } from '../config/env.js';
import type { AdminProductDto, DeliveryStreetDto, ProductDto } from '../types/catalog.js';

// Stored as a server path; prefixed so a frontend on another origin can load it.
export function publicImageUrl(imageUrl: string): string {
  return imageUrl.startsWith('/') ? `${env.PUBLIC_API_URL}${imageUrl}` : imageUrl;
}

export function toProduct(product: CakeProduct): ProductDto {
  return {
    id: product.id,
    slug: product.slug,
    name: { en: product.nameEn, he: product.nameHe },
    description: { en: product.descriptionEn, he: product.descriptionHe },
    ingredients: { en: product.ingredientEn, he: product.ingredientHe },
    allergens: { en: product.allergenEn, he: product.allergenHe },
    imageUrl: publicImageUrl(product.imageUrl),
    fixedSize: product.fixedSize,
    priceNis: product.priceNis,
  };
}

export function toAdminProduct(product: CakeProduct): AdminProductDto {
  return {
    ...toProduct(product),
    active: product.active,
    createdAt: product.createdAt.toISOString(),
    updatedAt: product.updatedAt.toISOString(),
  };
}

export function toDeliveryStreet(street: DeliveryStreet): DeliveryStreetDto {
  return { id: street.id, name: { en: street.nameEn, he: street.nameHe }, active: street.active };
}
