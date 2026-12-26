import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideTranslateService, TranslateLoader } from '@ngx-translate/core';
import { of } from 'rxjs';
import { API_BASE_URL } from '../shared/api';
import { Product } from '../shared/models/order';
import { Storefront } from './storefront';

function product(id: string, featured = false): Product {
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
    freezerStock: 0,
    featured,
    category: { id: 'other', name: { en: 'Other', he: 'אחר' } },
    tags: [],
  };
}

describe('Storefront', () => {
  let http: HttpTestingController;

  beforeEach(async () => {
    localStorage.clear();
    await TestBed.configureTestingModule({
      imports: [Storefront],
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

  function render(products: Product[]) {
    const fixture = TestBed.createComponent(Storefront);
    fixture.detectChanges();
    http.expectOne(`${API_BASE_URL}/products`).flush(products);
    fixture.detectChanges();
    return { fixture, element: fixture.nativeElement as HTMLElement };
  }

  function slugs(element: HTMLElement): (string | null)[] {
    return [...element.querySelectorAll('h3 a')].map((link) => link.getAttribute('href'));
  }

  it('opens with the featured cake and lists every other cake once', () => {
    const { element } = render([product('a'), product('b', true), product('c')]);

    expect(element.querySelector('.lead h3 a')?.getAttribute('href')).toBe('/shop/b');
    expect(slugs(element)).toEqual(['/shop/b', '/shop/a', '/shop/c']);
  });

  it('opens with the first cake when none is featured', () => {
    const { element } = render([product('a'), product('b')]);

    expect(element.querySelector('.lead h3 a')?.getAttribute('href')).toBe('/shop/a');
    expect(element.querySelector('.lead .eyebrow')).toBeNull();
  });

  it('shows search results as an even grid', () => {
    const { fixture, element } = render([product('a'), product('b', true)]);
    const search = element.querySelector('input[type="search"]') as HTMLInputElement;
    search.value = 'Cake b';
    search.dispatchEvent(new Event('input'));
    fixture.detectChanges();

    expect(element.querySelector('.lead')).toBeNull();
    expect(slugs(element)).toEqual(['/shop/b']);
  });
});
