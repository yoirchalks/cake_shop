import { TestBed } from '@angular/core/testing';
import { provideTranslateService, TranslateLoader } from '@ngx-translate/core';
import { of } from 'rxjs';
import { PanSize } from '../../../shared/pan-sizes';
import { CatalogProduct, ProductCarousel } from './product-carousel';

const pans: PanSize[] = [
  {
    id: 'english-cake',
    name: { en: 'English cake pan', he: 'תבנית אינגליש קייק' },
    shape: 'rect',
    widthCm: 11,
    lengthCm: 25,
    heightCm: 7,
    label: '25×11×7 cm',
  },
  {
    id: 'round-24',
    name: { en: 'Round 24 cm', he: 'עגולה 24 ס״מ' },
    shape: 'round',
    widthCm: 24,
    lengthCm: 24,
    heightCm: 6,
    label: 'Ø24×6 cm',
  },
];

function product(
  id: string,
  nameEn: string,
  active: boolean,
  panId: string | null,
  priceNis = 100,
  category = { id: 'other', name: { en: 'Other', he: 'אחר' } },
  tags: CatalogProduct['tags'] = [],
): CatalogProduct {
  const pan = pans.find((size) => size.id === panId) ?? null;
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
    imageUrls: [`/img/${id}.png`],
    fixedSize: pan?.label ?? '18 cm',
    priceNis,
    regularPriceNis: priceNis,
    inFreezer: false,
    category,
    tags,
    active,
    featured: false,
    pan,
  };
}

const cheesecakes = { id: 'cheesecakes', name: { en: 'Cheesecakes', he: 'עוגות גבינה' } };
const glutenFree = { id: 't1', name: { en: 'Gluten free', he: 'ללא גלוטן' } };
const vegan = { id: 't2', name: { en: 'Vegan', he: 'טבעוני' } };

const products = [
  product('p1', 'Chocolate Cake', true, 'round-24', 150, undefined, [glutenFree]),
  product('p2', 'Lemon Loaf', true, 'english-cake', 90, undefined, [glutenFree, vegan]),
  product('p3', 'Cheesecake', false, null, 120, cheesecakes),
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
    fixture.componentRef.setInput('categories', [cheesecakes]);
    fixture.componentRef.setInput('tags', [glutenFree, vegan]);
    fixture.componentRef.setInput('pans', pans);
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
    const [status, , size] = Array.from(element.querySelectorAll('select'));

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

  it('filters by category and by every selected tag', () => {
    const { fixture, element, featured } = render();
    const [, category] = Array.from(element.querySelectorAll('select'));
    const tagToggle = (name: string) =>
      Array.from(element.querySelectorAll<HTMLButtonElement>('.tag-toggle')).find(
        (button) => button.textContent?.trim() === name,
      ) as HTMLButtonElement;

    category.value = 'cheesecakes';
    category.dispatchEvent(new Event('change'));
    fixture.detectChanges();
    expect(featured()).toBe('Cheesecake');

    category.value = '';
    category.dispatchEvent(new Event('change'));
    fixture.detectChanges();
    tagToggle('Gluten free').click();
    fixture.detectChanges();
    expect(featured()).toBe('Chocolate Cake');
    expect(tagToggle('Gluten free').getAttribute('aria-pressed')).toBe('true');

    tagToggle('Vegan').click();
    fixture.detectChanges();
    expect(featured()).toBe('Lemon Loaf');
    expect(element.querySelector('.arrow-next')?.hasAttribute('disabled')).toBe(true);

    const match = element.querySelector('.tag-match') as HTMLSelectElement;
    match.value = 'any';
    match.dispatchEvent(new Event('change'));
    fixture.detectChanges();
    expect(element.querySelector('.arrow-next')?.hasAttribute('disabled')).toBe(false);

    match.value = 'all';
    match.dispatchEvent(new Event('change'));
    tagToggle('Vegan').click();
    tagToggle('Gluten free').click();
    fixture.detectChanges();
    expect(element.querySelector('.arrow-next')?.hasAttribute('disabled')).toBe(false);
  });

  it('sorts by price', () => {
    const { fixture, element, featured } = render();
    const sort = Array.from(element.querySelectorAll('select')).at(-1) as HTMLSelectElement;

    sort.value = 'price-desc';
    sort.dispatchEvent(new Event('change'));
    fixture.detectChanges();
    expect(featured()).toBe('Chocolate Cake');

    sort.value = 'price-asc';
    sort.dispatchEvent(new Event('change'));
    fixture.detectChanges();
    expect(featured()).toBe('Lemon Loaf');
  });
});
