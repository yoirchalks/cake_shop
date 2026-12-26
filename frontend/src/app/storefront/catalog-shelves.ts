import { sortLabels } from '../shared/catalog-filter';
import { BilingualText, Locale, Product } from '../shared/models/order';

// Smaller categories share one row, so the shop is not a stack of near-empty carousels.
export const MIN_SHELF_SIZE = 3;

export interface CatalogShelf {
  id: string;
  // null for the row that collects the small categories.
  name: BilingualText | null;
  products: Product[];
}

export function catalogShelves(products: readonly Product[], locale: Locale): CatalogShelf[] {
  const categories = new Map(products.map(({ category }) => [category.id, category]));
  const shelves: CatalogShelf[] = [];
  const rest: Product[] = [];
  for (const { id, name } of sortLabels(categories.values(), locale)) {
    const matches = products.filter((product) => product.category.id === id);
    if (matches.length >= MIN_SHELF_SIZE) {
      shelves.push({ id, name, products: matches });
    } else {
      rest.push(...matches);
    }
  }
  return rest.length ? [...shelves, { id: 'mixed-categories', name: null, products: rest }] : shelves;
}
