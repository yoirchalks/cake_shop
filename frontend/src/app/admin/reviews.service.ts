import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { API_BASE_URL } from '../shared/api';
import { Review } from '../shared/models/review';

const API_URL = `${API_BASE_URL}/admin/reviews`;

export interface AdminReview extends Review {
  hidden: boolean;
  product: { id: string; slug: string; nameEn: string; nameHe: string };
  userEmail: string;
}

@Injectable({
  providedIn: 'root',
})
export class AdminReviewsService {
  private readonly http = inject(HttpClient);

  list(): Observable<AdminReview[]> {
    return this.http.get<AdminReview[]>(API_URL);
  }

  setHidden(id: string, hidden: boolean): Observable<AdminReview> {
    return this.http.patch<AdminReview>(`${API_URL}/${encodeURIComponent(id)}/hidden`, { hidden });
  }

  remove(id: string): Observable<void> {
    return this.http.delete<void>(`${API_URL}/${encodeURIComponent(id)}`);
  }
}
