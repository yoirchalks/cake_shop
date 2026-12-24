import { BilingualText, Locale, ProductLabel } from './models/order';
import { findPanSize, PanSize } from './pan-sizes';

// Size filter value for products whose size is not one of the known pans.
export const OTHER_SIZE = 'other';
// Matches the API's default category; listed last when sorting by category.
export const OTHER_CATEGORY_ID = 'other';

export const CATALOG_SORTS = ['default', 'name', 'price-asc', 'price-desc', 'category'] as const;
export type CatalogSort = (typeof CATALOG_SORTS)[number];

export const TAG_MATCHES = ['all', 'any'] as const;
export type TagMatch = (typeof TAG_MATCHES)[number];

export interface FilterableProduct {
  name: BilingualText;
  fixedSize: string;
  priceNis: number;
  category: ProductLabel;
  tags: ProductLabel[];
}

export interface CatalogFilterValues {
  query: string;
  size: string;
  category: string;
  tags: readonly string[];
  // Whether a product needs every selected tag or at least one.
  tagMatch: TagMatch;
}

export interface SizeOptions {
  pans: PanSize[];
  hasOther: boolean;
}

export interface LabelOptions {
  categories: ProductLabel[];
  tags: ProductLabel[];
}

export function sizeFilterValue(fixedSize: string, pans: readonly PanSize[]): string {
  return findPanSize(pans, fixedSize)?.id ?? OTHER_SIZE;
}

export function catalogSizeOptions(
  products: readonly FilterableProduct[],
  pans: readonly PanSize[],
): SizeOptions {
  const used = new Set(products.map((product) => sizeFilterValue(product.fixedSize, pans)));
  return {
    pans: pans.filter((pan) => used.has(pan.id)),
    hasOther: used.has(OTHER_SIZE),
  };
}

function compareLabels(a: ProductLabel, b: ProductLabel, locale: Locale): number {
  return (
    Number(a.id === OTHER_CATEGORY_ID) - Number(b.id === OTHER_CATEGORY_ID) ||
    a.name[locale].localeCompare(b.name[locale], locale)
  );
}

export function sortLabels(labels: Iterable<ProductLabel>, locale: Locale): ProductLabel[] {
  return [...labels].sort((a, b) => compareLabels(a, b, locale));
}

// Only categories and tags that some product uses are offered as filters.
export function catalogLabelOptions(
  products: readonly FilterableProduct[],
  locale: Locale,
): LabelOptions {
  const categories = new Map<string, ProductLabel>();
  const tags = new Map<string, ProductLabel>();
  for (const product of products) {
    categories.set(product.category.id, product.category);
    product.tags.forEach((tag) => tags.set(tag.id, tag));
  }
  return {
    categories: sortLabels(categories.values(), locale),
    tags: sortLabels(tags.values(), locale),
  };
}

export function matchesCatalogFilters(
  product: FilterableProduct,
  { query, size, category, tags, tagMatch }: CatalogFilterValues,
  pans: readonly PanSize[],
): boolean {
  const text = query.trim().toLocaleLowerCase();
  const hasTag = (id: string) => product.tags.some((item) => item.id === id);
  const searchable = [product.name, product.category.name, ...product.tags.map((tag) => tag.name)];
  return (
    (!size || sizeFilterValue(product.fixedSize, pans) === size) &&
    (!category || product.category.id === category) &&
    (!tags.length || (tagMatch === 'all' ? tags.every(hasTag) : tags.some(hasTag))) &&
    (!text ||
      [...searchable.flatMap((name) => [name.en, name.he]), product.fixedSize].some((value) =>
        value.toLocaleLowerCase().includes(text),
      ))
  );
}

// 'default' keeps the catalog's own order.
export function sortCatalog<T extends FilterableProduct>(
  products: readonly T[],
  sort: CatalogSort,
  locale: Locale,
): T[] {
  const byName = (a: T, b: T) => a.name[locale].localeCompare(b.name[locale], locale);
  const compare: Record<CatalogSort, ((a: T, b: T) => number) | null> = {
    default: null,
    name: byName,
    'price-asc': (a, b) => a.priceNis - b.priceNis || byName(a, b),
    'price-desc': (a, b) => b.priceNis - a.priceNis || byName(a, b),
    category: (a, b) => compareLabels(a.category, b.category, locale) || byName(a, b),
  };
  const comparator = compare[sort];
  return comparator ? [...products].sort(comparator) : [...products];
}
