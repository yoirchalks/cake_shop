import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { API_BASE_URL } from '../api';
import { MyReview, ProductReviews, Review, ReviewInput } from '../models/review';

function reviewsUrl(slug: string): string {
  return `${API_BASE_URL}/products/${encodeURIComponent(slug)}/reviews`;
}

@Injectable({
  providedIn: 'root',
})
export class ReviewsService {
  private readonly http = inject(HttpClient);

  list(slug: string): Observable<ProductReviews> {
    return this.http.get<ProductReviews>(reviewsUrl(slug));
  }

  mine(slug: string): Observable<MyReview> {
    return this.http.get<MyReview>(`${reviewsUrl(slug)}/mine`);
  }

  save(slug: string, input: ReviewInput): Observable<Review> {
    return this.http.put<Review>(`${reviewsUrl(slug)}/mine`, input);
  }

  remove(slug: string): Observable<void> {
    return this.http.delete<void>(`${reviewsUrl(slug)}/mine`);
  }
}
