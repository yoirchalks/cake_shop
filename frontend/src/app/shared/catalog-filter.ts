import { BilingualText } from './models/order';
import { findPanSize, PAN_SIZES } from './pan-sizes';

// Size filter value for products whose size is not one of the known pans.
export const OTHER_SIZE = 'other';

export interface FilterableProduct {
  name: BilingualText;
  fixedSize: string;
}

export interface CatalogFilterValues {
  query: string;
  size: string;
}

export interface SizeOptions {
  pans: string[];
  hasOther: boolean;
}

export function sizeFilterValue(fixedSize: string): string {
  return findPanSize(fixedSize)?.id ?? OTHER_SIZE;
}

export function catalogSizeOptions(products: readonly FilterableProduct[]): SizeOptions {
  const used = new Set(products.map((product) => sizeFilterValue(product.fixedSize)));
  return {
    pans: PAN_SIZES.filter((pan) => used.has(pan.id)).map((pan) => pan.id),
    hasOther: used.has(OTHER_SIZE),
  };
}

export function matchesCatalogFilters(
  product: FilterableProduct,
  { query, size }: CatalogFilterValues,
): boolean {
  const text = query.trim().toLocaleLowerCase();
  return (
    (!size || sizeFilterValue(product.fixedSize) === size) &&
    (!text ||
      [product.name.en, product.name.he, product.fixedSize].some((value) =>
        value.toLocaleLowerCase().includes(text),
      ))
  );
}
