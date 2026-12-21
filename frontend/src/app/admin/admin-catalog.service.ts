import { Injectable, signal } from '@angular/core';

export const INGREDIENT_UNITS = [
  'g',
  'kg',
  'oz',
  'lb',
  'ml',
  'l',
  'tsp',
  'tbsp',
  'cup',
  'fl_oz',
  'piece',
] as const;

export type IngredientUnit = (typeof INGREDIENT_UNITS)[number];

export const CUP_ML = 240;

export const ML_PER_VOLUME_UNIT: Partial<Record<IngredientUnit, number>> = {
  ml: 1,
  l: 1000,
  tsp: 5,
  tbsp: 15,
  cup: CUP_ML,
  fl_oz: 29.5735295625,
};

export interface Product {
  id: string;
  nameEn: string;
  nameHe: string;
  imageUrl: string;
  size: string;
  price: number;
}

export interface CommonIngredient {
  nameEn: string;
  nameHe: string;
  gramsPerCup: number | null;
}

export interface RecipeIngredient extends CommonIngredient {
  quantity: number;
  unit: IngredientUnit;
}

@Injectable({
  providedIn: 'root',
})
export class AdminCatalogService {
  readonly products = signal<Product[]>([
    {
      id: 'chocolate-celebration',
      nameEn: 'Chocolate Celebration Cake',
      nameHe: 'עוגת חגיגה שוקולד',
      imageUrl: '/assets/cake-placeholder.svg',
      size: '20 cm',
      price: 185,
    },
    {
      id: 'vanilla-berry',
      nameEn: 'Vanilla Berry Cake',
      nameHe: 'עוגת וניל ופירות יער',
      imageUrl: '/assets/cake-placeholder.svg',
      size: '20 cm',
      price: 210,
    },
  ]);

  readonly recipes = signal<Record<string, RecipeIngredient[]>>({
    'chocolate-celebration': [
      {
        nameEn: 'All-purpose flour',
        nameHe: 'קמח לבן',
        gramsPerCup: 122,
        quantity: 2,
        unit: 'cup',
      },
      {
        nameEn: 'Dark chocolate',
        nameHe: 'שוקולד מריר',
        gramsPerCup: null,
        quantity: 240,
        unit: 'g',
      },
      {
        nameEn: 'Vanilla extract',
        nameHe: 'תמצית וניל',
        gramsPerCup: 227,
        quantity: 1,
        unit: 'tsp',
      },
    ],
  });

  addProduct(product: Omit<Product, 'id'>): void {
    this.products.update((products) => [...products, { ...product, id: crypto.randomUUID() }]);
  }

  addIngredient(productId: string, ingredient: RecipeIngredient): boolean {
    const current = this.recipes()[productId] ?? [];
    const name = ingredient.nameEn.toLocaleLowerCase();
    if (current.some((existing) => existing.nameEn.toLocaleLowerCase() === name)) {
      return false;
    }

    this.recipes.update((recipes) => ({ ...recipes, [productId]: [...current, ingredient] }));
    return true;
  }

  findIngredient(nameEn: string): CommonIngredient | undefined {
    const name = nameEn.trim().toLocaleLowerCase();
    return Object.values(this.recipes())
      .flat()
      .find((ingredient) => ingredient.nameEn.toLocaleLowerCase() === name);
  }

  removeIngredient(productId: string, nameEn: string): void {
    this.recipes.update((recipes) => ({
      ...recipes,
      [productId]: (recipes[productId] ?? []).filter((ingredient) => ingredient.nameEn !== nameEn),
    }));
  }
}
