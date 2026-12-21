import { TestBed } from '@angular/core/testing';
import { provideTranslateService, TranslateLoader } from '@ngx-translate/core';
import { of } from 'rxjs';
import { CatalogProduct, ProductCarousel } from './product-carousel';

function product(
  id: string,
  nameEn: string,
  active: boolean,
  panId: string | null,
): CatalogProduct {
  return {
    id,
    slug: id,
    name: { en: nameEn, he: `${nameEn} he` },
    description: { en: 'd', he: 'ד' },
    ingredients: { en: 'i', he: 'ר' },
    allergens: [],
    allergenNote: null,
    deducedAllergens: [],
    allergenOverride: false,
    overrideAllergens: [],
    imageUrl: `/img/${id}.png`,
    fixedSize: panId ?? '18 cm',
    priceNis: 100,
    active,
    panId,
  };
}

const products = [
  product('p1', 'Chocolate Cake', true, 'round-24'),
  product('p2', 'Lemon Loaf', true, 'english-cake'),
  product('p3', 'Cheesecake', false, null),
];

describe('ProductCarousel', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ProductCarousel],
      providers: [
        provideTranslateService({
          loader: () => ({ getTranslation: () => of({}) }) satisfies TranslateLoader,
        }),
      ],
    }).compileComponents();
  });

  function render() {
    const fixture = TestBed.createComponent(ProductCarousel);
    fixture.componentRef.setInput('products', products);
    fixture.detectChanges();
    const element = fixture.nativeElement as HTMLElement;
    const featured = () => element.querySelector('.feature-card h4')?.textContent?.trim();
    return { fixture, element, featured };
  }

  it('shows one featured product and moves with the arrows', () => {
    const { fixture, element, featured } = render();
    expect(featured()).toBe('Chocolate Cake');

    (element.querySelector('.arrow-next') as HTMLButtonElement).click();
    fixture.detectChanges();
    expect(featured()).toBe('Lemon Loaf');

    (element.querySelector('.arrow-previous') as HTMLButtonElement).click();
    (element.querySelector('.arrow-previous') as HTMLButtonElement).click();
    fixture.detectChanges();
    expect(featured()).toBe('Cheesecake');
  });

  it('searches by English or Hebrew name', () => {
    const { fixture, element, featured } = render();
    const search = element.querySelector('input[type="search"]') as HTMLInputElement;

    search.value = 'lemon loaf he';
    search.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    expect(featured()).toBe('Lemon Loaf');
    expect(element.querySelector('.arrow-next')?.hasAttribute('disabled')).toBe(true);

    search.value = 'nothing';
    search.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    expect(element.querySelector('.feature-card')).toBeNull();
  });

  it('filters by status and pan size', () => {
    const { fixture, element, featured } = render();
    const [status, size] = Array.from(element.querySelectorAll('select'));

    status.value = 'inactive';
    status.dispatchEvent(new Event('change'));
    fixture.detectChanges();
    expect(featured()).toBe('Cheesecake');

    status.value = 'all';
    status.dispatchEvent(new Event('change'));
    size.value = 'english-cake';
    size.dispatchEvent(new Event('change'));
    fixture.detectChanges();
    expect(featured()).toBe('Lemon Loaf');
  });
});
