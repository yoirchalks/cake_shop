import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideTranslateService, TranslateLoader } from '@ngx-translate/core';
import { of } from 'rxjs';
import { API_BASE_URL } from '../../shared/api';
import { Product } from '../../shared/models/order';
import { CartService } from '../../shared/services/cart.service';
import { Freezer } from './freezer';

function product(id: string, freezerStock: number): Product {
  return {
    id,
    slug: id,
    name: { en: `Cake ${id}`, he: `עוגה ${id}` },
    description: { en: 'Sweet', he: 'מתוקה' },
    allergens: [],
    allergenNote: null,
    imageUrl: 'https://example.com/cake.png',
    imageUrls: ['https://example.com/cake.png'],
    fixedSize: '20 cm',
    priceNis: 100,
    freezerPriceNis: 83,
    freezerStock,
    featured: false,
    category: { id: 'other', name: { en: 'Other', he: 'אחר' } },
    tags: [],
  };
}

describe('Freezer', () => {
  let http: HttpTestingController;

  beforeEach(async () => {
    localStorage.clear();
    await TestBed.configureTestingModule({
      imports: [Freezer],
      providers: [
        provideRouter([]),
        provideHttpClient(),
        provideHttpClientTesting(),
        provideTranslateService({
          loader: () => ({ getTranslation: () => of({}) }) satisfies TranslateLoader,
        }),
      ],
    }).compileComponents();
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  function render(products: Product[]) {
    const fixture = TestBed.createComponent(Freezer);
    fixture.detectChanges();
    http.expectOne(`${API_BASE_URL}/products`).flush(products);
    fixture.detectChanges();
    return fixture.nativeElement as HTMLElement;
  }

  it('stocks only cakes left in the freezer, three to a shelf, with the regular price struck out', () => {
    const element = render([
      product('a', 2),
      product('b', 0),
      product('c', 1),
      product('d', 1),
      product('e', 4),
    ]);

    const shelves = [...element.querySelectorAll('.shelf')];
    expect(shelves.map((shelf) => shelf.querySelectorAll('.cake').length)).toEqual([3, 1]);
    expect(element.textContent).not.toContain('Cake b');
    expect(element.querySelector('.cake s')?.textContent).toContain('100');
    expect(element.querySelector('.cake .price')?.textContent).toContain('83');
  });

  it('says the freezer is empty when no cake is in it', () => {
    const element = render([product('a', 0)]);

    expect(element.querySelector('.shelf')).toBeNull();
    expect(element.querySelector('.empty')).not.toBeNull();
  });

  it('adds a frozen cake to the cart as its own line at the freezer price', () => {
    const element = render([product('a', 2)]);

    (element.querySelector('.cake .add button') as HTMLButtonElement).click();
    expect(TestBed.inject(CartService).items()).toEqual([
      jasmine.objectContaining({ productId: 'a', fromFreezer: true, unitPriceNis: 83, quantity: 1 }),
    ]);
  });
});
