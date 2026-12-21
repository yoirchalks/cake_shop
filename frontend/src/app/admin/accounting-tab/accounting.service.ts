import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { API_BASE_URL } from '../../shared/api';

const API_URL = `${API_BASE_URL}/accounting`;

export interface ScannedReceipt {
  vendor: string | null;
  date: string | null;
  currency: string | null;
  total: number | null;
  items: { description: string; quantity: number | null; total: number }[];
}

export interface SaveReceiptRequest {
  vendor: string | null;
  purchasedOn: string;
  totalNis: number | null;
  items: { description: string; quantity: number | null; amountNis: number }[];
}

export interface ExpenseSummary {
  id: string;
  description: string;
  vendor: string | null;
  quantity: number | null;
  amountNis: number;
  spentOn: string;
}

export interface AccountingSummary {
  revenueNis: number;
  expensesNis: number;
  netNis: number;
  recentExpenses: ExpenseSummary[];
}

@Injectable({
  providedIn: 'root',
})
export class AccountingService {
  private readonly http = inject(HttpClient);

  getSummary(): Observable<AccountingSummary> {
    return this.http.get<AccountingSummary>(`${API_URL}/summary`);
  }

  scanReceipt(imageBase64: string): Observable<ScannedReceipt> {
    return this.http.post<ScannedReceipt>(`${API_URL}/receipts/scan`, {
      imageBase64,
      mimeType: 'image/jpeg',
    });
  }

  saveReceipt(request: SaveReceiptRequest): Observable<unknown> {
    return this.http.post(`${API_URL}/receipts`, request);
  }
}
