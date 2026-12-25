import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideTranslateService, TranslateLoader } from '@ngx-translate/core';
import { of } from 'rxjs';
import { API_BASE_URL } from '../../shared/api';
import { Product } from '../../shared/models/order';
import { Freezer } from './freezer';

function product(id: string, inFreezer: boolean): Product {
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
    priceNis: inFreezer ? 83 : 100,
    regularPriceNis: 100,
    featured: false,
    inFreezer,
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

  it('stocks only freezer cakes, three to a shelf, with the regular price struck out', () => {
    const element = render([
      product('a', true),
      product('b', false),
      product('c', true),
      product('d', true),
      product('e', true),
    ]);

    const shelves = [...element.querySelectorAll('.shelf')];
    expect(shelves.map((shelf) => shelf.querySelectorAll('.cake').length)).toEqual([3, 1]);
    expect(element.textContent).not.toContain('Cake b');
    expect(element.querySelector('.cake s')?.textContent).toContain('100');
    expect(element.querySelector('.cake .sale')?.textContent).toContain('83');
  });

  it('says the freezer is empty when no cake is in it', () => {
    const element = render([product('a', false)]);

    expect(element.querySelector('.shelf')).toBeNull();
    expect(element.querySelector('.empty')).not.toBeNull();
  });
});
