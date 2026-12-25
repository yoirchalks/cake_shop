import { TestBed } from '@angular/core/testing';
import { Product } from '../models/order';
import { CartService, MAX_CART_QUANTITY } from './cart.service';

function product(id: string, priceNis: number, freezerStock = 0): Product {
  return {
    id,
    slug: id,
    name: { en: id, he: id },
    description: { en: '', he: '' },
    allergens: [],
    allergenNote: null,
    imageUrl: '',
    imageUrls: [],
    fixedSize: 'Ø22×6 cm',
    priceNis,
    freezerPriceNis: Math.round(priceNis * 0.83),
    freezerStock,
    featured: false,
    category: { id: 'other', name: { en: 'Other', he: 'אחר' } },
    tags: [],
  };
}

describe('CartService', () => {
  let cart: CartService;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({});
    cart = TestBed.inject(CartService);
  });

  it('adds cakes and totals the display subtotal', () => {
    cart.add(product('a', 100));
    cart.add(product('a', 100));
    cart.add(product('b', 50));
    expect(cart.count()).toBe(3);
    expect(cart.subtotalNis()).toBe(250);
  });

  it('removes a line at zero and caps the quantity', () => {
    cart.setQuantity(product('a', 100), MAX_CART_QUANTITY + 10);
    expect(cart.quantityOf('a')).toBe(MAX_CART_QUANTITY);
    cart.changeQuantity('a', false, 0);
    expect(cart.items()).toEqual([]);
  });

  it('drops cakes no longer sold and refreshes prices from the catalog', () => {
    cart.add(product('a', 100));
    cart.add(product('b', 50));
    cart.syncWithCatalog([product('a', 120)]);
    expect(cart.items().map((line) => [line.productId, line.unitPriceNis])).toEqual([['a', 120]]);
  });

  it('keeps frozen and freshly baked copies of a cake as separate lines', () => {
    const cake = product('a', 100, 2);
    cart.add(cake);
    cart.add(cake, true);
    cart.add(cake, true);
    cart.add(cake, true);
    expect(cart.items().map((line) => [line.fromFreezer, line.unitPriceNis, line.quantity])).toEqual([
      [false, 100, 1],
      [true, 83, 2],
    ]);
    cart.changeQuantity('a', true, 0);
    expect(cart.quantityOf('a')).toBe(1);
  });

  it('stops a frozen line at the freezer stock when its quantity is changed', () => {
    cart.setQuantity(product('a', 100, 2), 1, true);
    cart.changeQuantity('a', true, 5);
    expect(cart.quantityOf('a', true)).toBe(2);
  });

  it('trims frozen cakes to what is left in the freezer', () => {
    cart.setQuantity(product('a', 100, 3), 3, true);
    cart.syncWithCatalog([product('a', 100, 1)]);
    expect(cart.quantityOf('a', true)).toBe(1);
    cart.syncWithCatalog([product('a', 100, 0)]);
    expect(cart.items()).toEqual([]);
  });

  it('reads carts saved before the freezer as freshly baked cakes', () => {
    localStorage.setItem(
      'cake-shop-cart',
      JSON.stringify([{ productId: 'a', name: { en: 'a', he: 'a' }, unitPriceNis: 100, quantity: 1 }]),
    );
    TestBed.resetTestingModule();
    expect(TestBed.inject(CartService).quantityOf('a', false)).toBe(1);
  });

  it('restores the cart from storage', () => {
    cart.add(product('a', 100));
    TestBed.resetTestingModule();
    expect(TestBed.inject(CartService).quantityOf('a')).toBe(1);
  });
});
