import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { provideTranslateService, TranslateLoader } from '@ngx-translate/core';
import { of } from 'rxjs';
import { API_BASE_URL } from '../shared/api';
import { Product, ProductLabel } from '../shared/models/order';
import { CartService } from '../shared/services/cart.service';
import { Storefront } from './storefront';

const other: ProductLabel = { id: 'other', name: { en: 'Other', he: 'אחר' } };
const cheese: ProductLabel = { id: 'cheese', name: { en: 'Cheese', he: 'גבינה' } };

function product(id: string, category = other, changes: Partial<Product> = {}): Product {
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
    featured: false,
    category,
    tags: [],
    ...changes,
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

  async function render(products: Product[], queryParams = {}) {
    await TestBed.inject(Router).navigate([], { queryParams });
    const fixture = TestBed.createComponent(Storefront);
    fixture.detectChanges();
    http.expectOne(`${API_BASE_URL}/products`).flush(products);
    fixture.detectChanges();
    return { fixture, element: fixture.nativeElement as HTMLElement };
  }

  function links(element: Element): (string | null)[] {
    return [...element.querySelectorAll('h3 a')].map((link) => link.getAttribute('href'));
  }

  it('gives every category its own shelf, with the default category last', async () => {
    const { element } = await render([product('a'), product('b', cheese), product('c')]);

    expect([...element.querySelectorAll('app-product-shelf')].map(links)).toEqual([
      ['/shop/b'],
      ['/shop/a', '/shop/c'],
    ]);
  });

  it('features a featured cake, or the first cake when there is none', async () => {
    const { element } = await render([product('a'), product('b', cheese, { featured: true })]);
    expect(element.querySelector('app-feature-cake h2')?.textContent).toBe('Cake b');
  });

  it('sells the freezer shelf at the freezer price', async () => {
    const { element } = await render([product('a', other, { freezerStock: 2 }), product('b')]);
    const freezer = element.querySelector('.freezer') as HTMLElement;

    expect(links(freezer)).toEqual(['/shop/a']);
    expect(freezer.querySelector('.price')?.textContent).toContain('83');
    (freezer.querySelector('.add button') as HTMLButtonElement).click();
    expect(TestBed.inject(CartService).quantityOf('a', true)).toBe(1);
  });

  it('shows one category from the URL as a grid', async () => {
    const { element } = await render([product('a'), product('b', cheese)], {
      view: 'all',
      category: 'cheese',
    });

    expect(element.querySelector('app-product-shelf')).toBeNull();
    expect(links(element)).toEqual(['/shop/b']);
  });

  it('moves from the shelves to matching products when searching', async () => {
    const { fixture, element } = await render([product('a'), product('b')]);
    const search = element.querySelector('input[type="search"]') as HTMLInputElement;
    search.value = 'Cake b';
    search.dispatchEvent(new Event('input'));
    await fixture.whenStable();
    fixture.detectChanges();

    expect(links(element)).toEqual(['/shop/b']);
  });

  it('opens a cake in the detail panel and closes it', async () => {
    const { fixture, element } = await render([product('a')], { view: 'all' });
    (element.querySelector('h3 a') as HTMLAnchorElement).click();
    fixture.detectChanges();
    await fixture.whenStable();

    const dialog = element.querySelector('dialog') as HTMLDialogElement;
    expect(dialog.open).toBeTrue();
    dialog.dispatchEvent(new Event('close'));
    fixture.detectChanges();
    expect(element.querySelector('dialog')).toBeNull();
  });
});
