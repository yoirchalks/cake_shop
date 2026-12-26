import { sortLabels } from '../shared/catalog-filter';
import { Locale, Product, ProductLabel } from '../shared/models/order';

export interface CatalogShelf {
  category: ProductLabel;
  products: Product[];
}

export function catalogShelves(products: readonly Product[], locale: Locale): CatalogShelf[] {
  const categories = new Map(products.map(({ category }) => [category.id, category]));
  return sortLabels(categories.values(), locale).map((category) => ({
    category,
    products: products.filter((product) => product.category.id === category.id),
  }));
}
