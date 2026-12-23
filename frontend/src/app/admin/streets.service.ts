import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { API_BASE_URL } from '../shared/api';
import { DeliveryStreet } from '../shared/models/order';

const API_URL = `${API_BASE_URL}/admin/delivery-streets`;

// The admin list includes hidden streets, so it carries the flag the storefront doesn't need.
export type AdminStreet = DeliveryStreet & { active: boolean };

@Injectable({
  providedIn: 'root',
})
export class StreetsService {
  private readonly http = inject(HttpClient);

  list(): Observable<AdminStreet[]> {
    return this.http.get<AdminStreet[]>(API_URL);
  }

  create(nameEn: string, nameHe: string): Observable<AdminStreet> {
    return this.http.post<AdminStreet>(API_URL, { nameEn, nameHe });
  }

  setActive(id: string, active: boolean): Observable<AdminStreet> {
    return this.http.patch<AdminStreet>(`${API_URL}/${encodeURIComponent(id)}`, { active });
  }
}
