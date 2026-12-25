import { TestBed } from '@angular/core/testing';
import { Product } from '../models/order';
import { CartService, MAX_CART_QUANTITY } from './cart.service';

function product(id: string, priceNis: number): Product {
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
    regularPriceNis: priceNis,
    inFreezer: false,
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
    cart.changeQuantity('a', 0);
    expect(cart.items()).toEqual([]);
  });

  it('drops cakes no longer sold and refreshes prices from the catalog', () => {
    cart.add(product('a', 100));
    cart.add(product('b', 50));
    cart.syncWithCatalog([product('a', 120)]);
    expect(cart.items().map((line) => [line.productId, line.unitPriceNis])).toEqual([['a', 120]]);
  });

  it('restores the cart from storage', () => {
    cart.add(product('a', 100));
    TestBed.resetTestingModule();
    expect(TestBed.inject(CartService).quantityOf('a')).toBe(1);
  });
});
