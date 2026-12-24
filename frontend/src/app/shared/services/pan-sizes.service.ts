import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { API_BASE_URL } from '../api';
import { BilingualText } from '../models/order';
import { PanShape, PanSize } from '../pan-sizes';

export interface PanSizePayload {
  name: BilingualText;
  shape: PanShape;
  widthCm: number;
  lengthCm: number;
  heightCm: number;
}

const ADMIN_URL = `${API_BASE_URL}/admin/pan-sizes`;

@Injectable({
  providedIn: 'root',
})
export class PanSizesService {
  private readonly http = inject(HttpClient);

  list(): Observable<PanSize[]> {
    return this.http.get<PanSize[]>(`${API_BASE_URL}/pan-sizes`);
  }

  create({ name, ...dimensions }: PanSizePayload): Observable<PanSize> {
    return this.http.post<PanSize>(ADMIN_URL, {
      nameEn: name.en,
      nameHe: name.he,
      ...dimensions,
    });
  }

  remove(id: string): Observable<void> {
    return this.http.delete<void>(`${ADMIN_URL}/${encodeURIComponent(id)}`);
  }
}
