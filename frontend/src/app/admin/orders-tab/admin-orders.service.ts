import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { API_BASE_URL } from '../../shared/api';
import { AdminOrder, BilingualText, FridayDetails, OrderStatus } from '../../shared/models/order';

const API_URL = `${API_BASE_URL}/admin`;

export interface ProductionCake {
  productId: string | null;
  name: BilingualText;
  quantity: number;
}

export interface ProductionSummary {
  friday: FridayDetails;
  orderCount: number;
  cakes: ProductionCake[];
  ingredients: { ingredientId: string; name: BilingualText; quantity: number; unit: string }[];
  cakesWithoutRecipe: ProductionCake[];
}

@Injectable({
  providedIn: 'root',
})
export class AdminOrdersService {
  private readonly http = inject(HttpClient);

  list(): Observable<AdminOrder[]> {
    return this.http.get<AdminOrder[]>(`${API_URL}/orders`);
  }

  updateStatus(id: string, status: OrderStatus): Observable<AdminOrder> {
    return this.http.patch<AdminOrder>(`${API_URL}/orders/${encodeURIComponent(id)}/status`, {
      status,
    });
  }

  markCashPaid(id: string): Observable<AdminOrder> {
    return this.http.post<AdminOrder>(`${API_URL}/orders/${encodeURIComponent(id)}/cash-paid`, {});
  }

  production(friday: string): Observable<ProductionSummary> {
    return this.http.get<ProductionSummary>(`${API_URL}/production`, {
      params: new HttpParams().set('friday', friday),
    });
  }

  // Fetched through HttpClient, not a plain link, so the admin bearer token is sent.
  productionCsv(friday: string): Observable<Blob> {
    return this.http.get(`${API_URL}/production.csv`, {
      params: new HttpParams().set('friday', friday),
      responseType: 'blob',
    });
  }
}
