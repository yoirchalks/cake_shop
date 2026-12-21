import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { API_BASE_URL } from '../api';
import { CreateOrderInput, Order, UpdateOrderInput } from '../models/order';

const API_URL = `${API_BASE_URL}/orders`;

export type MockPaymentOutcome = 'success' | 'failure';

// guestEmail is required by the API for callers that are not signed in.
function guestBody(guestEmail: string | null): { guestEmail?: string } {
  return guestEmail ? { guestEmail } : {};
}

@Injectable({
  providedIn: 'root',
})
export class OrdersService {
  private readonly http = inject(HttpClient);

  create(input: CreateOrderInput): Observable<Order> {
    return this.http.post<Order>(API_URL, input);
  }

  listMine(): Observable<Order[]> {
    return this.http.get<Order[]>(API_URL);
  }

  get(id: string, guestEmail: string | null): Observable<Order> {
    const params = guestEmail ? new HttpParams().set('guestEmail', guestEmail) : undefined;
    return this.http.get<Order>(`${API_URL}/${encodeURIComponent(id)}`, { params });
  }

  update(id: string, changes: UpdateOrderInput, guestEmail: string | null): Observable<Order> {
    return this.http.patch<Order>(`${API_URL}/${encodeURIComponent(id)}`, {
      ...changes,
      ...guestBody(guestEmail),
    });
  }

  cancel(id: string, guestEmail: string | null): Observable<Order> {
    return this.http.post<Order>(`${API_URL}/${encodeURIComponent(id)}/cancel`, guestBody(guestEmail));
  }

  // Simulated payment only: no card details are sent anywhere.
  mockPay(id: string, outcome: MockPaymentOutcome, guestEmail: string | null): Observable<Order> {
    return this.http.post<Order>(`${API_URL}/${encodeURIComponent(id)}/mock-payment`, {
      outcome,
      ...guestBody(guestEmail),
    });
  }
}
