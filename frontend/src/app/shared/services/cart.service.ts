import { computed, Injectable, signal } from '@angular/core';
import { BilingualText, Product } from '../models/order';

const STORAGE_KEY = 'cake-shop-cart';
export const MAX_CART_QUANTITY = 50;

// Display copy only; the server recalculates prices and totals when the order is placed.
export interface CartLine {
  productId: string;
  name: BilingualText;
  fixedSize: string;
  imageUrl: string;
  unitPriceNis: number;
  quantity: number;
}

function isCartLine(value: unknown): value is CartLine {
  if (typeof value !== 'object' || value === null) return false;
  const line = value as Partial<CartLine>;
  return (
    typeof line.productId === 'string' &&
    typeof line.unitPriceNis === 'number' &&
    typeof line.quantity === 'number' &&
    typeof line.name?.en === 'string' &&
    typeof line.name.he === 'string'
  );
}

function readStoredCart(): CartLine[] {
  try {
    const stored: unknown = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '[]');
    return Array.isArray(stored) ? stored.filter(isCartLine) : [];
  } catch {
    return [];
  }
}

function clampQuantity(quantity: number): number {
  return Math.min(MAX_CART_QUANTITY, Math.max(0, Math.floor(quantity)));
}

@Injectable({
  providedIn: 'root',
})
export class CartService {
  private readonly lines = signal<CartLine[]>(readStoredCart());

  readonly items = this.lines.asReadonly();
  readonly count = computed(() => this.lines().reduce((sum, line) => sum + line.quantity, 0));
  readonly subtotalNis = computed(() =>
    this.lines().reduce((sum, line) => sum + line.unitPriceNis * line.quantity, 0),
  );

  quantityOf(productId: string): number {
    return this.lines().find((line) => line.productId === productId)?.quantity ?? 0;
  }

  add(product: Product): void {
    this.setQuantity(product, this.quantityOf(product.id) + 1);
  }

  setQuantity(product: Product, quantity: number): void {
    const next = clampQuantity(quantity);
    const others = this.lines().filter((line) => line.productId !== product.id);
    if (next === 0) {
      this.save(others);
      return;
    }
    const line: CartLine = {
      productId: product.id,
      name: product.name,
      fixedSize: product.fixedSize,
      imageUrl: product.imageUrl,
      unitPriceNis: product.priceNis,
      quantity: next,
    };
    const existing = this.lines().some((current) => current.productId === product.id);
    this.save(
      existing
        ? this.lines().map((current) => (current.productId === product.id ? line : current))
        : [...this.lines(), line],
    );
  }

  changeQuantity(productId: string, quantity: number): void {
    const next = clampQuantity(quantity);
    this.save(
      next === 0
        ? this.lines().filter((line) => line.productId !== productId)
        : this.lines().map((line) => (line.productId === productId ? { ...line, quantity: next } : line)),
    );
  }

  // Refreshes display copies from the live catalog and drops cakes that are no longer sold.
  syncWithCatalog(products: Product[]): void {
    const byId = new Map(products.map((product) => [product.id, product]));
    this.save(
      this.lines().flatMap((line) => {
        const product = byId.get(line.productId);
        return product
          ? [
              {
                ...line,
                name: product.name,
                fixedSize: product.fixedSize,
                imageUrl: product.imageUrl,
                unitPriceNis: product.priceNis,
              },
            ]
          : [];
      }),
    );
  }

  clear(): void {
    this.save([]);
  }

  private save(lines: CartLine[]): void {
    this.lines.set(lines);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(lines));
  }
}
