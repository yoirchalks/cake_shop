import { computed, Injectable, signal } from '@angular/core';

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

export const VOLUME_UNITS = INGREDIENT_UNITS.filter(
  (unit) => ML_PER_VOLUME_UNIT[unit] !== undefined,
);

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

export interface RecipeIngredient {
  nameEn: string;
  nameHe: string;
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
        quantity: 2,
        unit: 'cup',
      },
      {
        nameEn: 'Dark chocolate',
        nameHe: 'שוקולד מריר',
        quantity: 240,
        unit: 'g',
      },
      {
        nameEn: 'Vanilla extract',
        nameHe: 'תמצית וניל',
        quantity: 1,
        unit: 'tsp',
      },
    ],
  });

  // Grams per cup, keyed by lowercased English ingredient name.
  readonly densities = signal<Record<string, number>>({
    'all-purpose flour': 122,
    'vanilla extract': 227,
  });

  readonly usedIngredients = computed(() => {
    const densities = this.densities();
    const byName = new Map<
      string,
      CommonIngredient & { recipeCount: number; volumeUnit: IngredientUnit | null }
    >();
    for (const ingredient of Object.values(this.recipes()).flat()) {
      const key = ingredientKey(ingredient.nameEn);
      const existing = byName.get(key);
      const volumeUnit = ML_PER_VOLUME_UNIT[ingredient.unit] ? ingredient.unit : null;
      if (existing) {
        existing.recipeCount++;
        existing.volumeUnit ??= volumeUnit;
      } else {
        byName.set(key, {
          nameEn: ingredient.nameEn,
          nameHe: ingredient.nameHe,
          gramsPerCup: densities[key] ?? null,
          recipeCount: 1,
          volumeUnit,
        });
      }
    }
    return [...byName.values()].sort((a, b) => a.nameEn.localeCompare(b.nameEn));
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

  findIngredient(nameEn: string): RecipeIngredient | undefined {
    const name = ingredientKey(nameEn);
    return Object.values(this.recipes())
      .flat()
      .find((ingredient) => ingredientKey(ingredient.nameEn) === name);
  }

  densityOf(nameEn: string): number | null {
    return this.densities()[ingredientKey(nameEn)] ?? null;
  }

  setDensity(nameEn: string, gramsPerCup: number | null): void {
    const key = ingredientKey(nameEn);
    this.densities.update((densities) => {
      const next = { ...densities };
      if (gramsPerCup) {
        next[key] = gramsPerCup;
      } else {
        delete next[key];
      }
      return next;
    });
  }

  removeIngredient(productId: string, nameEn: string): void {
    this.recipes.update((recipes) => ({
      ...recipes,
      [productId]: (recipes[productId] ?? []).filter((ingredient) => ingredient.nameEn !== nameEn),
    }));
  }
}

function ingredientKey(nameEn: string): string {
  return nameEn.trim().toLocaleLowerCase();
}
