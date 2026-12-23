import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { map, Observable } from 'rxjs';
import { API_BASE_URL } from '../../shared/api';
import { Allergen } from '../../shared/allergens';
import { withApiHost } from '../../shared/image-url';
import { BilingualText, ProductLabel } from '../../shared/models/order';

export type { BilingualText, ProductLabel };

const API_URL = `${API_BASE_URL}/admin/products`;
const LABEL_URLS = {
  category: `${API_BASE_URL}/admin/categories`,
  tag: `${API_BASE_URL}/admin/tags`,
};

export type LabelKind = keyof typeof LABEL_URLS;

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
  category: ProductLabel;
  tags: ProductLabel[];
  active: boolean;
  featured: boolean;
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

export interface LabelSettings {
  categoryId: string;
  tagIds: string[];
}

export interface ProductPayload extends AllergenSettings, LabelSettings {
  nameEn: string;
  nameHe: string;
  descriptionEn: string;
  descriptionHe: string;
  fixedSize: string;
  priceNis: number;
}

function withImageHost(product: AdminProduct): AdminProduct {
  return { ...product, imageUrl: withApiHost(product.imageUrl) };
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

  update(
    id: string,
    changes: Partial<ProductPayload> & { featured?: boolean },
  ): Observable<AdminProduct> {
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

  listLabels(kind: LabelKind): Observable<ProductLabel[]> {
    return this.http.get<ProductLabel[]>(LABEL_URLS[kind]);
  }

  createLabel(kind: LabelKind, name: BilingualText): Observable<ProductLabel> {
    return this.http.post<ProductLabel>(LABEL_URLS[kind], { nameEn: name.en, nameHe: name.he });
  }
}
