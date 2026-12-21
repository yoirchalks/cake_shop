import type { Unit } from '@prisma/client';
import type { BilingualText } from './common.js';

export interface ProductDto {
  id: string;
  slug: string;
  name: BilingualText;
  description: BilingualText;
  ingredients: BilingualText;
  allergens: BilingualText;
  imageUrl: string;
  fixedSize: string;
  priceNis: number;
}

export interface AdminProductDto extends ProductDto {
  active: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface IngredientDto {
  id: string;
  name: BilingualText;
  gramsPerCup: number | null;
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
