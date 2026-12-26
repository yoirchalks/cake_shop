import { Product, ProductLabel } from '../shared/models/order';
import { catalogShelves } from './catalog-shelves';

const chocolate: ProductLabel = { id: 'chocolate', name: { en: 'Chocolate', he: 'שוקולד' } };
const cheese: ProductLabel = { id: 'cheese', name: { en: 'Cheese', he: 'גבינה' } };
const fruit: ProductLabel = { id: 'fruit', name: { en: 'Fruit', he: 'פירות' } };

function cakes(category: ProductLabel, count: number): Product[] {
  return Array.from({ length: count }, (_, index) => ({
    id: `${category.id}-${index}`,
    slug: `${category.id}-${index}`,
    name: { en: 'Cake', he: 'עוגה' },
    description: { en: '', he: '' },
    allergens: [],
    allergenNote: null,
    imageUrl: '',
    imageUrls: [],
    fixedSize: '24',
    priceNis: 100,
    freezerPriceNis: 83,
    freezerStock: 0,
    featured: false,
    category,
    tags: [],
  }));
}

describe('catalogShelves', () => {
  it('gives each category with enough cakes its own shelf, sorted by name', () => {
    const shelves = catalogShelves([...cakes(chocolate, 3), ...cakes(cheese, 4)], 'en');
    expect(shelves.map((shelf) => [shelf.id, shelf.products.length])).toEqual([
      ['cheese', 4],
      ['chocolate', 3],
    ]);
  });

  it('collects small categories in one unnamed shelf at the end', () => {
    const shelves = catalogShelves(
      [...cakes(cheese, 1), ...cakes(fruit, 2), ...cakes(chocolate, 3)],
      'en',
    );
    expect(shelves.map((shelf) => shelf.name?.en ?? null)).toEqual(['Chocolate', null]);
    expect(shelves[1].products.map((product) => product.id)).toEqual([
      'cheese-0',
      'fruit-0',
      'fruit-1',
    ]);
  });

  it('has no shelves for an empty catalog', () => {
    expect(catalogShelves([], 'en')).toEqual([]);
  });
});
