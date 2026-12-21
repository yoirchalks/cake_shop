import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { API_BASE_URL } from '../shared/api';
import { BilingualText } from './products-tab/admin-products.service';
import { IngredientUnit } from './units';

export interface RecipeLine {
  ingredientId: string;
  name: BilingualText;
  quantity: number;
  unit: IngredientUnit;
}

export interface ScannedRecipe {
  ingredients: {
    nameEn: string;
    nameHe: string;
    quantity: number | null;
    unit: IngredientUnit | null;
  }[];
}

export type RecipeLineInput = Pick<RecipeLine, 'ingredientId' | 'quantity' | 'unit'>;

function recipeUrl(productId: string): string {
  return `${API_BASE_URL}/admin/products/${encodeURIComponent(productId)}/recipe`;
}

@Injectable({
  providedIn: 'root',
})
export class RecipesService {
  private readonly http = inject(HttpClient);

  get(productId: string): Observable<RecipeLine[]> {
    return this.http.get<RecipeLine[]>(recipeUrl(productId));
  }

  scan(imageBase64: string): Observable<ScannedRecipe> {
    return this.http.post<ScannedRecipe>(`${API_BASE_URL}/recipes/scan`, {
      imageBase64,
      mimeType: 'image/jpeg',
    });
  }

  // The API replaces the whole recipe with these lines.
  replace(productId: string, lines: RecipeLineInput[]): Observable<RecipeLine[]> {
    return this.http.put<RecipeLine[]>(recipeUrl(productId), { lines });
  }
}
