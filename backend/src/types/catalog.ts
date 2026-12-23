import type { Allergen, Unit } from '@prisma/client';
import type { BilingualText } from './common.js';

// Used for both product categories and tags.
export interface ProductLabelDto {
  id: string;
  name: BilingualText;
}

export interface ProductDto {
  id: string;
  slug: string;
  name: BilingualText;
  description: BilingualText;
  // Built from the recipe's ingredient names.
  ingredients: BilingualText;
  allergens: Allergen[];
  allergenNote: BilingualText | null;
  imageUrl: string;
  fixedSize: string;
  priceNis: number;
  featured: boolean;
  category: ProductLabelDto;
  tags: ProductLabelDto[];
}

export interface AdminProductDto extends ProductDto {
  active: boolean;
  deducedAllergens: Allergen[];
  allergenOverride: boolean;
  overrideAllergens: Allergen[];
  createdAt: string;
  updatedAt: string;
}

export interface IngredientDto {
  id: string;
  name: BilingualText;
  gramsPerCup: number | null;
  allergens: Allergen[];
  recipeCount: number;
}

export interface RecipeLineDto {
  ingredientId: string;
  name: BilingualText;
  quantity: number;
  unit: Unit;
}

export interface DeliveryStreetDto {
  id: string;
  name: BilingualText;
  active: boolean;
}
