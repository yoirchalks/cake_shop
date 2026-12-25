import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideTranslateService, TranslateLoader } from '@ngx-translate/core';
import { of } from 'rxjs';
import { API_BASE_URL } from '../../shared/api';
import { AdminProduct } from './admin-products.service';
import { ProductsTab } from './products-tab';

const URL = `${API_BASE_URL}/admin/products`;
const CATEGORIES_URL = `${API_BASE_URL}/admin/categories`;
const TAGS_URL = `${API_BASE_URL}/admin/tags`;
const PAN_SIZES_URL = `${API_BASE_URL}/pan-sizes`;

const pans = [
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

const categories = [
  { id: 'other', name: { en: 'Other', he: 'אחר' } },
  { id: 'cheesecakes', name: { en: 'Cheesecakes', he: 'עוגות גבינה' } },
];
const tags = [{ id: 't1', name: { en: 'Gluten free', he: 'ללא גלוטן' } }];

const cake: AdminProduct = {
  id: 'p1',
  slug: 'chocolate',
  name: { en: 'Chocolate Cake', he: 'עוגת שוקולד' },
  description: { en: 'Rich', he: 'עשירה' },
  ingredients: { en: 'Flour', he: 'קמח' },
  allergens: ['gluten'],
  allergenNote: null,
  deducedAllergens: ['gluten'],
  allergenOverride: false,
  overrideAllergens: [],
  imageUrl: '/uploads/cake.png',
  imageUrls: ['/uploads/cake.png'],
  fixedSize: '25×11×7 cm',
  priceNis: 150,
  freezerPriceNis: 125,
  freezerStock: 0,
  category: { id: 'other', name: { en: 'Other', he: 'אחר' } },
  tags: [],
  active: true,
  featured: false,
};

describe('ProductsTab', () => {
  let http: HttpTestingController;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ProductsTab],
      providers: [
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

  function render() {
    const fixture = TestBed.createComponent(ProductsTab);
    fixture.detectChanges();
    http.expectOne(CATEGORIES_URL).flush(categories);
    http.expectOne(TAGS_URL).flush(tags);
    http.expectOne(PAN_SIZES_URL).flush(pans);
    http.expectOne(URL).flush([cake]);
    fixture.detectChanges();
    return { fixture, element: fixture.nativeElement as HTMLElement };
  }

  it('lists products from the API with images served by the API host', () => {
    const { element } = render();

    expect(element.textContent).toContain('Chocolate Cake');
    expect(element.textContent).toContain('עוגת שוקולד');
    const image = element.querySelector('.feature-image') as HTMLImageElement;
    expect(image.src).toBe(`${new globalThis.URL(API_BASE_URL).origin}/uploads/cake.png`);
  });

  it('creates a product with the chosen pan size as a multipart upload', () => {
    const { fixture, element } = render();
    const select = element.querySelector('select[name="pan"]') as HTMLSelectElement;
    select.value = 'round-24';
    select.dispatchEvent(new Event('change'));

    const tab = fixture.componentInstance;
    tab['draft'] = {
      nameEn: ' Berry Cake ',
      nameHe: 'עוגת פירות',
      descriptionEn: 'Fresh',
      descriptionHe: 'טרייה',
      price: 200,
    };
    tab['onImagesSelected']([
      new File(['x'], 'berry.png', { type: 'image/png' }),
      new File(['y'], 'slice.webp', { type: 'image/webp' }),
    ]);
    tab['addProduct']();

    const request = http.expectOne({ url: URL, method: 'POST' });
    const body = request.request.body as FormData;
    const payload = JSON.parse(body.get('payload') as string);
    expect(payload.nameEn).toBe('Berry Cake');
    expect(payload.fixedSize).toBe('Ø24×6 cm');
    expect(payload.priceNis).toBe(200);
    expect(payload.allergenOverride).toBe(false);
    expect(payload.allergenNoteEn).toBeNull();
    expect(payload.categoryId).toBe('other');
    expect(payload.tagIds).toEqual([]);
    expect((body.getAll('images') as File[]).map((file) => file.name)).toEqual([
      'berry.png',
      'slice.webp',
    ]);

    request.flush({ ...cake, id: 'p2', name: { en: 'Berry Cake', he: 'עוגת פירות' } });
    fixture.detectChanges();
    expect(element.textContent).toContain('Berry Cake');
  });

  it('does not send a product without an image', () => {
    const { fixture } = render();
    const tab = fixture.componentInstance;
    tab['draft'] = {
      nameEn: 'No Image',
      nameHe: 'ללא תמונה',
      descriptionEn: 'a',
      descriptionHe: 'b',
      price: 100,
    };
    tab['addProduct']();

    http.expectNone({ url: URL, method: 'POST' });
    expect(tab['imageError']()).toBe(true);
  });

  it('rejects more images than a product can hold', () => {
    const { fixture } = render();
    const tab = fixture.componentInstance;
    const files = Array.from(
      { length: 9 },
      (_, index) => new File(['x'], `cake-${index}.png`, { type: 'image/png' }),
    );
    tab['onImagesSelected'](files);
    expect(tab['imageError']()).toBe(true);
  });

  it('shows an error instead of sending a product with a fractional price', () => {
    const { fixture } = render();
    const tab = fixture.componentInstance;
    tab['draft'] = {
      nameEn: 'Cake',
      nameHe: 'עוגה',
      descriptionEn: 'a',
      descriptionHe: 'b',
      price: 89.9,
    };
    tab['onImagesSelected']([new File(['x'], 'cake.png', { type: 'image/png' })]);
    tab['addProduct']();

    http.expectNone({ url: URL, method: 'POST' });
    expect(tab['fieldsError']()).toBe(true);
  });

  it('rejects an allergen note given in only one language', () => {
    const { fixture } = render();
    const tab = fixture.componentInstance;
    tab['draft'] = {
      nameEn: 'Cake',
      nameHe: 'עוגה',
      descriptionEn: 'a',
      descriptionHe: 'b',
      price: 100,
    };
    tab['onImagesSelected']([new File(['x'], 'cake.png', { type: 'image/png' })]);
    tab['allergenSettings'].update((settings) => ({
      ...settings,
      allergenNoteEn: 'May contain nuts',
    }));
    tab['addProduct']();

    http.expectNone({ url: URL, method: 'POST' });
    expect(tab['noteError']()).toBe(true);
  });

  it('saves an allergen override from the featured card', () => {
    const { fixture, element } = render();

    (element.querySelector('.card-actions .secondary-button') as HTMLButtonElement).click();
    fixture.detectChanges();
    const override = element.querySelector(
      '.allergen-edit input[type="checkbox"]',
    ) as HTMLInputElement;
    override.click();
    fixture.detectChanges();
    (element.querySelector('.edit-actions .primary-button') as HTMLButtonElement).click();

    const request = http.expectOne({ url: `${URL}/p1`, method: 'PUT' });
    const payload = JSON.parse((request.request.body as FormData).get('payload') as string);
    expect(payload).toEqual({
      allergenOverride: true,
      overrideAllergens: ['gluten'],
      allergenNoteEn: null,
      allergenNoteHe: null,
    });
    request.flush({ ...cake, allergenOverride: true, overrideAllergens: ['gluten'] });
  });

  it('saves a new category and tags from the featured card', () => {
    const { fixture, element } = render();

    (element.querySelectorAll('.card-actions .secondary-button')[1] as HTMLButtonElement).click();
    fixture.detectChanges();
    const category = element.querySelector('.allergen-edit select') as HTMLSelectElement;
    category.value = 'cheesecakes';
    category.dispatchEvent(new Event('change'));
    (element.querySelector('.allergen-edit input[type="checkbox"]') as HTMLInputElement).click();
    fixture.detectChanges();
    (element.querySelector('.edit-actions .primary-button') as HTMLButtonElement).click();

    const request = http.expectOne({ url: `${URL}/p1`, method: 'PUT' });
    const payload = JSON.parse((request.request.body as FormData).get('payload') as string);
    expect(payload).toEqual({ categoryId: 'cheesecakes', tagIds: ['t1'] });
    request.flush({ ...cake, category: categories[1], tags });
    fixture.detectChanges();
    expect(element.querySelector('.tag-category')?.textContent).toContain('Cheesecakes');
  });

  it('saves edited name, description, size and price from the featured card', () => {
    const { fixture, element } = render();

    (element.querySelectorAll('.card-actions .secondary-button')[2] as HTMLButtonElement).click();
    fixture.detectChanges();
    const editor = element.querySelector('app-details-editor') as HTMLElement;
    const [nameEn, , price] = Array.from(editor.querySelectorAll('input'));
    nameEn.value = '  Dark Chocolate Cake ';
    nameEn.dispatchEvent(new Event('input'));
    price.value = '175';
    price.dispatchEvent(new Event('input'));
    const size = editor.querySelector('select') as HTMLSelectElement;
    size.value = 'Ø24×6 cm';
    size.dispatchEvent(new Event('change'));
    fixture.detectChanges();
    (element.querySelector('.edit-actions .primary-button') as HTMLButtonElement).click();

    const request = http.expectOne({ url: `${URL}/p1`, method: 'PUT' });
    const payload = JSON.parse((request.request.body as FormData).get('payload') as string);
    expect(payload).toEqual({
      nameEn: 'Dark Chocolate Cake',
      nameHe: 'עוגת שוקולד',
      descriptionEn: 'Rich',
      descriptionHe: 'עשירה',
      fixedSize: 'Ø24×6 cm',
      priceNis: 175,
    });
    request.flush({ ...cake, name: { ...cake.name, en: 'Dark Chocolate Cake' }, priceNis: 175 });
    fixture.detectChanges();
    expect(element.querySelector('.feature-card h4')?.textContent).toContain('Dark Chocolate Cake');
    expect(element.querySelector('.feature-card .price')?.textContent).toContain('175');
  });

  it('adds several cakes to the freezer and takes some out', () => {
    const { fixture, element } = render();
    const amount = element.querySelector('.freezer-amount') as HTMLInputElement;
    amount.value = '4';
    amount.dispatchEvent(new Event('input'));
    fixture.detectChanges();

    (element.querySelector('.freezer-add') as HTMLButtonElement).click();
    const added = http.expectOne({ url: `${URL}/p1/freezer`, method: 'PATCH' });
    expect(added.request.body).toEqual({ change: 4 });
    added.flush({ ...cake, freezerStock: 4 });
    fixture.detectChanges();
    expect(element.querySelector('.freezer-count')?.textContent).toContain('4');
    expect(element.querySelector('.feature-card .tag-freezer')?.textContent).toContain('125');

    (element.querySelector('.freezer-remove') as HTMLButtonElement).click();
    const removed = http.expectOne({ url: `${URL}/p1/freezer`, method: 'PATCH' });
    expect(removed.request.body).toEqual({ change: -4 });
    removed.flush({ ...cake, freezerStock: 0 });
  });

  it('does not save details with a blank name or a fractional price', () => {
    const { fixture, element } = render();

    (element.querySelectorAll('.card-actions .secondary-button')[2] as HTMLButtonElement).click();
    fixture.detectChanges();
    const [, nameHe, price] = Array.from(
      element.querySelectorAll<HTMLInputElement>('app-details-editor input'),
    );
    nameHe.value = '   ';
    nameHe.dispatchEvent(new Event('input'));
    price.value = '12.5';
    price.dispatchEvent(new Event('input'));
    (element.querySelector('.edit-actions .primary-button') as HTMLButtonElement).click();
    fixture.detectChanges();

    http.expectNone({ url: `${URL}/p1`, method: 'PUT' });
    expect(element.querySelector('.allergen-edit .error')).not.toBeNull();
  });

  it('adds a category to the choices', () => {
    const { fixture, element } = render();
    const form = element.querySelector('app-label-form form') as HTMLFormElement;
    const [nameEn, nameHe] = Array.from(form.querySelectorAll('input'));
    nameEn.value = 'Desserts';
    nameEn.dispatchEvent(new Event('input'));
    nameHe.value = 'קינוחים';
    nameHe.dispatchEvent(new Event('input'));
    form.dispatchEvent(new Event('submit'));

    const request = http.expectOne({ url: CATEGORIES_URL, method: 'POST' });
    expect(request.request.body).toEqual({ nameEn: 'Desserts', nameHe: 'קינוחים' });
    request.flush({ id: 'desserts', name: { en: 'Desserts', he: 'קינוחים' } });
    fixture.detectChanges();

    expect(fixture.componentInstance['categories']().map((item) => item.id)).toContain('desserts');
  });

  it('explains why a category with a blank name is not added', () => {
    const { fixture, element } = render();
    const form = element.querySelector('app-label-form form') as HTMLFormElement;
    const [nameEn, nameHe] = Array.from(form.querySelectorAll('input'));
    nameEn.value = 'Desserts';
    nameEn.dispatchEvent(new Event('input'));
    nameHe.value = '   ';
    nameHe.dispatchEvent(new Event('input'));
    form.dispatchEvent(new Event('submit'));
    fixture.detectChanges();

    http.expectNone({ url: CATEGORIES_URL, method: 'POST' });
    expect(form.querySelector('[role="alert"]')).not.toBeNull();
  });

  it('deletes a product after confirmation', () => {
    const { fixture, element } = render();
    spyOn(window, 'confirm').and.returnValue(true);

    (element.querySelector('.delete-button') as HTMLButtonElement).click();
    http.expectOne({ url: `${URL}/p1`, method: 'DELETE' }).flush(null);
    fixture.detectChanges();

    expect(element.textContent).not.toContain('Chocolate Cake');
  });

  it('keeps the product when deletion is not confirmed', () => {
    const { element } = render();
    spyOn(window, 'confirm').and.returnValue(false);

    (element.querySelector('.delete-button') as HTMLButtonElement).click();

    http.expectNone({ url: `${URL}/p1`, method: 'DELETE' });
    expect(element.textContent).toContain('Chocolate Cake');
  });

  it('deactivates a product', () => {
    const { fixture, element } = render();

    (element.querySelectorAll('.card-actions .secondary-button')[2] as HTMLButtonElement).click();
    const request = http.expectOne({ url: `${URL}/p1/active`, method: 'PATCH' });
    expect(request.request.body).toEqual({ active: false });
    request.flush({ ...cake, active: false });
    fixture.detectChanges();

    expect(element.querySelector('.feature-card.inactive')).not.toBeNull();
  });

  it('features a product on the home page', () => {
    const { fixture, element } = render();

    (element.querySelector('.featured-button') as HTMLButtonElement).click();
    const request = http.expectOne({ url: `${URL}/p1`, method: 'PUT' });
    expect(JSON.parse((request.request.body as FormData).get('payload') as string)).toEqual({
      featured: true,
    });
    request.flush({ ...cake, featured: true });
    fixture.detectChanges();

    expect(element.querySelector('.tag-featured')).not.toBeNull();
    expect(element.querySelector('.featured-button')?.getAttribute('aria-pressed')).toBe('true');
  });
});
