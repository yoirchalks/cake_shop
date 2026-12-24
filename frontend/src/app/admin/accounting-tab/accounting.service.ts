import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { API_BASE_URL } from '../../shared/api';

const API_URL = `${API_BASE_URL}/accounting`;

export interface ScannedReceipt {
  vendor: string | null;
  date: string | null;
  currency: string | null;
  subtotal: number | null;
  tax: number | null;
  taxRate: number | null;
  total: number | null;
  items: { description: string; quantity: number | null; total: number }[];
}

export interface SaveReceiptRequest {
  vendor: string | null;
  purchasedOn: string;
  totalNis: number | null;
  items: { description: string; quantity: number | null; amountNis: number }[];
}

export type EntryKind = 'income' | 'expense';

export interface ManualEntryRequest {
  kind: EntryKind;
  description: string;
  amountNis: number;
  date: string;
}

export interface TransactionSummary {
  id: string;
  kind: EntryKind;
  description: string;
  vendor: string | null;
  amountNis: number;
  date: string;
}

export interface CashDueOrder {
  id: string;
  contactName: string;
  friday: string;
  totalNis: number;
}

export interface AccountingSummary {
  revenueNis: number;
  expensesNis: number;
  netNis: number;
  recentTransactions: TransactionSummary[];
  cashDueOrders: CashDueOrder[];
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

  addEntry(request: ManualEntryRequest): Observable<unknown> {
    return this.http.post(`${API_URL}/entries`, request);
  }

  updateEntry(
    kind: EntryKind,
    id: string,
    request: Omit<ManualEntryRequest, 'kind'>,
  ): Observable<unknown> {
    return this.http.patch(`${API_URL}/entries/${kind}/${encodeURIComponent(id)}`, request);
  }

  deleteEntry(kind: EntryKind, id: string): Observable<unknown> {
    return this.http.delete(`${API_URL}/entries/${kind}/${encodeURIComponent(id)}`);
  }
}
