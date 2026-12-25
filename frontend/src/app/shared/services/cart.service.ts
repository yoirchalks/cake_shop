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
  // A frozen cake is its own line, sold at the freezer price from limited stock.
  fromFreezer: boolean;
  // Refreshed from the catalog, so frozen lines stop at the freezer stock.
  maxQuantity: number;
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
    // Carts saved before the freezer existed hold only freshly baked cakes.
    return Array.isArray(stored)
      ? stored.filter(isCartLine).map((line) => ({
          ...line,
          fromFreezer: line.fromFreezer === true,
          maxQuantity: typeof line.maxQuantity === 'number' ? line.maxQuantity : MAX_CART_QUANTITY,
        }))
      : [];
  } catch {
    return [];
  }
}

// The most of a product one cart line may hold: frozen cakes are limited by the freezer stock.
export function maxCartQuantity(product: Product, fromFreezer: boolean): number {
  return fromFreezer ? Math.min(MAX_CART_QUANTITY, product.freezerStock) : MAX_CART_QUANTITY;
}

function clampQuantity(quantity: number, max = MAX_CART_QUANTITY): number {
  return Math.min(max, Math.max(0, Math.floor(quantity)));
}

function isLine(line: CartLine, productId: string, fromFreezer: boolean): boolean {
  return line.productId === productId && line.fromFreezer === fromFreezer;
}

function unitPrice(product: Product, fromFreezer: boolean): number {
  return fromFreezer ? product.freezerPriceNis : product.priceNis;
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

  quantityOf(productId: string, fromFreezer = false): number {
    return this.lines().find((line) => isLine(line, productId, fromFreezer))?.quantity ?? 0;
  }

  add(product: Product, fromFreezer = false): void {
    this.setQuantity(product, this.quantityOf(product.id, fromFreezer) + 1, fromFreezer);
  }

  setQuantity(product: Product, quantity: number, fromFreezer = false): void {
    const maxQuantity = maxCartQuantity(product, fromFreezer);
    const next = clampQuantity(quantity, maxQuantity);
    if (next === 0) {
      this.changeQuantity(product.id, fromFreezer, 0);
      return;
    }
    const line: CartLine = {
      productId: product.id,
      name: product.name,
      fixedSize: product.fixedSize,
      imageUrl: product.imageUrl,
      unitPriceNis: unitPrice(product, fromFreezer),
      quantity: next,
      fromFreezer,
      maxQuantity,
    };
    const existing = this.lines().some((current) => isLine(current, product.id, fromFreezer));
    this.save(
      existing
        ? this.lines().map((current) => (isLine(current, product.id, fromFreezer) ? line : current))
        : [...this.lines(), line],
    );
  }

  changeQuantity(productId: string, fromFreezer: boolean, quantity: number): void {
    this.save(
      this.lines().flatMap((line) => {
        if (!isLine(line, productId, fromFreezer)) return [line];
        const next = clampQuantity(quantity, line.maxQuantity);
        return next === 0 ? [] : [{ ...line, quantity: next }];
      }),
    );
  }

  // Refreshes display copies from the live catalog, drops cakes that are no longer sold,
  // and trims frozen cakes to what is left in the freezer.
  syncWithCatalog(products: Product[]): void {
    const byId = new Map(products.map((product) => [product.id, product]));
    this.save(
      this.lines().flatMap((line) => {
        const product = byId.get(line.productId);
        const maxQuantity = product ? maxCartQuantity(product, line.fromFreezer) : 0;
        const quantity = clampQuantity(line.quantity, maxQuantity);
        return product && quantity > 0
          ? [
              {
                ...line,
                name: product.name,
                fixedSize: product.fixedSize,
                imageUrl: product.imageUrl,
                unitPriceNis: unitPrice(product, line.fromFreezer),
                quantity,
                maxQuantity,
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
