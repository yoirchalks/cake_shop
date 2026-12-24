import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { map, Observable } from 'rxjs';
import { API_BASE_URL } from '../api';
import { withImageHosts } from '../image-url';
import {
  DeliveryStreet,
  FridayDetails,
  FulfillmentInfo,
  PaymentConfig,
  Product,
} from '../models/order';

@Injectable({
  providedIn: 'root',
})
export class ShopService {
  private readonly http = inject(HttpClient);

  products(): Observable<Product[]> {
    return this.http
      .get<Product[]>(`${API_BASE_URL}/products`)
      .pipe(map((products) => products.map(withImageHosts)));
  }

  product(slug: string): Observable<Product> {
    return this.http
      .get<Product>(`${API_BASE_URL}/products/${encodeURIComponent(slug)}`)
      .pipe(map(withImageHosts));
  }

  fridays(): Observable<FridayDetails[]> {
    return this.http.get<FridayDetails[]>(`${API_BASE_URL}/schedule/fridays`);
  }

  fulfillment(): Observable<FulfillmentInfo> {
    return this.http.get<FulfillmentInfo>(`${API_BASE_URL}/fulfillment`);
  }

  paymentConfig(): Observable<PaymentConfig> {
    return this.http.get<PaymentConfig>(`${API_BASE_URL}/payment-config`);
  }

  deliveryStreets(): Observable<DeliveryStreet[]> {
    return this.http.get<DeliveryStreet[]>(`${API_BASE_URL}/delivery-streets`);
  }
}
