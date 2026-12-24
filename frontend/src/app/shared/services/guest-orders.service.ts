import { Injectable } from '@angular/core';

const STORAGE_KEY = 'cake-shop-guest-orders';

// Remembers, in this browser, which email a guest used for each order so the order page
// can load without asking again, even after the tab is closed. The API still checks the email on every call.
@Injectable({
  providedIn: 'root',
})
export class GuestOrdersService {
  emailFor(orderId: string): string | null {
    return this.read()[orderId] ?? null;
  }

  remember(orderId: string, email: string): void {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ ...this.read(), [orderId]: email }));
  }

  private read(): Record<string, string> {
    try {
      const stored: unknown = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '{}');
      return typeof stored === 'object' && stored !== null ? (stored as Record<string, string>) : {};
    } catch {
      return {};
    }
  }
}
