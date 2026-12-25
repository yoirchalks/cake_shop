import type { Allergen, PanShape, Unit } from '@prisma/client';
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
  allergens: Allergen[];
  allergenNote: BilingualText | null;
  // The cover, which is also imageUrls[0].
  imageUrl: string;
  imageUrls: string[];
  fixedSize: string;
  priceNis: number;
  // Frozen cakes are sold separately from the regular listing, at this price.
  freezerPriceNis: number;
  freezerStock: number;
  featured: boolean;
  category: ProductLabelDto;
  tags: ProductLabelDto[];
}

export interface AdminProductDto extends ProductDto {
  // Built from the recipe's ingredient names; shown to admins only.
  ingredients: BilingualText;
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

export interface PanSizeDto {
  id: string;
  name: BilingualText;
  shape: PanShape;
  widthCm: number;
  lengthCm: number;
  heightCm: number;
  // Stored as a product's fixedSize.
  label: string;
}

export interface DeliveryStreetDto {
  id: string;
  name: BilingualText;
  active: boolean;
}
