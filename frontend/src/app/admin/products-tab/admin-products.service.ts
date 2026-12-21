import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { map, Observable } from 'rxjs';
import { API_BASE_URL } from '../../shared/api';
import { Allergen } from '../allergens';

const API_URL = `${API_BASE_URL}/admin/products`;
// Uploaded images are served by the API host outside /api.
const API_ORIGIN = new URL(API_BASE_URL).origin;

export interface BilingualText {
  en: string;
  he: string;
}

export interface AdminProduct {
  id: string;
  slug: string;
  name: BilingualText;
  description: BilingualText;
  // Built from the recipe by the API.
  ingredients: BilingualText;
  allergens: Allergen[];
  allergenNote: BilingualText | null;
  imageUrl: string;
  fixedSize: string;
  priceNis: number;
  active: boolean;
  deducedAllergens: Allergen[];
  allergenOverride: boolean;
  overrideAllergens: Allergen[];
}

export interface AllergenSettings {
  allergenOverride: boolean;
  overrideAllergens: Allergen[];
  allergenNoteEn: string | null;
  allergenNoteHe: string | null;
}

export interface ProductPayload extends AllergenSettings {
  nameEn: string;
  nameHe: string;
  descriptionEn: string;
  descriptionHe: string;
  fixedSize: string;
  priceNis: number;
}

function withImageHost(product: AdminProduct): AdminProduct {
  return product.imageUrl.startsWith('/')
    ? { ...product, imageUrl: `${API_ORIGIN}${product.imageUrl}` }
    : product;
}

@Injectable({
  providedIn: 'root',
})
export class AdminProductsService {
  private readonly http = inject(HttpClient);

  list(): Observable<AdminProduct[]> {
    return this.http
      .get<AdminProduct[]>(API_URL)
      .pipe(map((products) => products.map(withImageHost)));
  }

  create(payload: ProductPayload, image: File): Observable<AdminProduct> {
    const body = new FormData();
    body.append('payload', JSON.stringify(payload));
    body.append('image', image);
    return this.http.post<AdminProduct>(API_URL, body).pipe(map(withImageHost));
  }

  update(id: string, changes: Partial<ProductPayload>): Observable<AdminProduct> {
    const body = new FormData();
    body.append('payload', JSON.stringify(changes));
    return this.http
      .put<AdminProduct>(`${API_URL}/${encodeURIComponent(id)}`, body)
      .pipe(map(withImageHost));
  }

  setActive(id: string, active: boolean): Observable<AdminProduct> {
    return this.http
      .patch<AdminProduct>(`${API_URL}/${encodeURIComponent(id)}/active`, { active })
      .pipe(map(withImageHost));
  }

  remove(id: string): Observable<void> {
    return this.http.delete<void>(`${API_URL}/${encodeURIComponent(id)}`);
  }
}
