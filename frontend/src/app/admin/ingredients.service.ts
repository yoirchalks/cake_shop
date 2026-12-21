import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { API_BASE_URL } from '../shared/api';
import { Allergen } from '../shared/allergens';
import { BilingualText } from './products-tab/admin-products.service';

const API_URL = `${API_BASE_URL}/admin/ingredients`;

export interface Ingredient {
  id: string;
  name: BilingualText;
  gramsPerCup: number | null;
  allergens: Allergen[];
  recipeCount: number;
}

export interface NewIngredient {
  nameEn: string;
  nameHe: string;
  gramsPerCup: number | null;
}

export interface IngredientChanges {
  gramsPerCup?: number | null;
  allergens?: Allergen[];
}

@Injectable({
  providedIn: 'root',
})
export class IngredientsService {
  private readonly http = inject(HttpClient);

  list(): Observable<Ingredient[]> {
    return this.http.get<Ingredient[]>(API_URL);
  }

  // Without allergens, the API suggests them from the name.
  create(ingredient: NewIngredient): Observable<Ingredient> {
    return this.http.post<Ingredient>(API_URL, ingredient);
  }

  update(id: string, changes: IngredientChanges): Observable<Ingredient> {
    return this.http.patch<Ingredient>(`${API_URL}/${encodeURIComponent(id)}`, changes);
  }

  remove(id: string): Observable<void> {
    return this.http.delete<void>(`${API_URL}/${encodeURIComponent(id)}`);
  }
}
