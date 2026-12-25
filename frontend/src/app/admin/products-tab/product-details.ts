import { AdminProduct } from './admin-products.service';

export interface ProductDetails {
  nameEn: string;
  nameHe: string;
  descriptionEn: string;
  descriptionHe: string;
  fixedSize: string;
  priceNis: number | null;
}

export type ValidProductDetails = ProductDetails & { priceNis: number };

export function productDetails(product: AdminProduct): ProductDetails {
  return {
    nameEn: product.name.en,
    nameHe: product.name.he,
    descriptionEn: product.description.en,
    descriptionHe: product.description.he,
    fixedSize: product.fixedSize,
    priceNis: product.regularPriceNis,
  };
}

// Trimmed details, or null when a text is blank or the price is not a positive whole number.
export function normalizeDetails(details: ProductDetails): ValidProductDetails | null {
  const texts = {
    nameEn: details.nameEn.trim(),
    nameHe: details.nameHe.trim(),
    descriptionEn: details.descriptionEn.trim(),
    descriptionHe: details.descriptionHe.trim(),
    fixedSize: details.fixedSize.trim(),
  };
  const { priceNis } = details;
  if (
    Object.values(texts).some((value) => !value) ||
    priceNis === null ||
    !Number.isInteger(priceNis) ||
    priceNis <= 0
  ) {
    return null;
  }
  return { ...texts, priceNis };
}
