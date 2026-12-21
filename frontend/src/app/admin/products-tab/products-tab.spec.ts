import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideTranslateService, TranslateLoader } from '@ngx-translate/core';
import { of } from 'rxjs';
import { API_BASE_URL } from '../../shared/api';
import { AdminProduct } from './admin-products.service';
import { ProductsTab } from './products-tab';

const URL = `${API_BASE_URL}/admin/products`;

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
  fixedSize: '25×11×7 cm',
  priceNis: 150,
  active: true,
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
    tab['onImageSelected'](new File(['x'], 'berry.png', { type: 'image/png' }));
    tab['addProduct']();

    const request = http.expectOne({ url: URL, method: 'POST' });
    const body = request.request.body as FormData;
    const payload = JSON.parse(body.get('payload') as string);
    expect(payload.nameEn).toBe('Berry Cake');
    expect(payload.fixedSize).toBe('Ø24×6 cm');
    expect(payload.priceNis).toBe(200);
    expect(payload.allergenOverride).toBe(false);
    expect(payload.allergenNoteEn).toBeNull();
    expect((body.get('image') as File).name).toBe('berry.png');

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
    tab['onImageSelected'](new File(['x'], 'cake.png', { type: 'image/png' }));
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

    (element.querySelectorAll('.card-actions .secondary-button')[1] as HTMLButtonElement).click();
    const request = http.expectOne({ url: `${URL}/p1/active`, method: 'PATCH' });
    expect(request.request.body).toEqual({ active: false });
    request.flush({ ...cake, active: false });
    fixture.detectChanges();

    expect(element.querySelector('.feature-card.inactive')).not.toBeNull();
  });
});
