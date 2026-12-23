import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideTranslateService, TranslateLoader } from '@ngx-translate/core';
import { of } from 'rxjs';
import { API_BASE_URL } from '../../shared/api';
import { Ingredient } from '../ingredients.service';
import { IngredientsTab } from './ingredients-tab';

const URL = `${API_BASE_URL}/admin/ingredients`;

const flour: Ingredient = {
  id: 'i1',
  name: { en: 'All-purpose flour', he: 'קמח לבן' },
  gramsPerCup: 122,
  allergens: ['gluten'],
  recipeCount: 2,
};
const chocolate: Ingredient = {
  id: 'i2',
  name: { en: 'Dark chocolate', he: 'שוקולד מריר' },
  gramsPerCup: null,
  allergens: [],
  recipeCount: 0,
};

describe('IngredientsTab', () => {
  let http: HttpTestingController;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [IngredientsTab],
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

  function createTab() {
    const fixture = TestBed.createComponent(IngredientsTab);
    fixture.detectChanges();
    http.expectOne(URL).flush([flour, chocolate]);
    fixture.detectChanges();
    const element = fixture.nativeElement as HTMLElement;
    const densityInput = (row: number) =>
      element.querySelectorAll<HTMLInputElement>('tbody input[type="number"]')[row];
    return { fixture, element, densityInput };
  }

  it('lists ingredients from the API with their density and allergens', () => {
    const { element, densityInput } = createTab();

    expect(element.textContent).toContain('All-purpose flour');
    expect(element.textContent).toContain('שוקולד מריר');
    expect(densityInput(0).value).toBe('122');
    expect(densityInput(1).value).toBe('');
  });

  it('keeps the previous weight and explains why when a non-positive one is entered', () => {
    const { fixture, element, densityInput } = createTab();

    densityInput(0).value = '-5';
    densityInput(0).dispatchEvent(new Event('change'));
    fixture.detectChanges();

    http.expectNone({ url: `${URL}/i1`, method: 'PATCH' });
    expect(densityInput(0).value).toBe('122');
    expect(element.querySelector('[role="alert"]')).not.toBeNull();
  });

  it('saves grams for the chosen measure as grams per cup', () => {
    const { fixture, element, densityInput } = createTab();
    const select = element.querySelectorAll<HTMLSelectElement>('tbody select')[1];
    select.value = 'tbsp';
    select.dispatchEvent(new Event('change'));
    fixture.detectChanges();

    densityInput(1).value = '10';
    densityInput(1).dispatchEvent(new Event('change'));
    const request = http.expectOne({ url: `${URL}/i2`, method: 'PATCH' });
    expect(request.request.body).toEqual({ gramsPerCup: 160 });
    request.flush({ ...chocolate, gramsPerCup: 160 });
    fixture.detectChanges();

    expect(densityInput(1).value).toBe('10');
  });

  it('rejects a non-positive density without saving', () => {
    const { densityInput } = createTab();

    densityInput(0).value = '-5';
    densityInput(0).dispatchEvent(new Event('change'));

    http.expectNone({ url: `${URL}/i1`, method: 'PATCH' });
    expect(densityInput(0).value).toBe('122');
  });

  it('tags an allergen on an ingredient', () => {
    const { fixture, element } = createTab();

    element.querySelectorAll<HTMLButtonElement>('.allergen-cell .link-button')[0].click();
    fixture.detectChanges();
    // Checkboxes follow the allergen order: gluten, eggs, milk, ...
    element.querySelectorAll<HTMLInputElement>('.allergen-grid input')[2].click();

    const request = http.expectOne({ url: `${URL}/i1`, method: 'PATCH' });
    expect(request.request.body).toEqual({ allergens: ['gluten', 'milk'] });
    request.flush({ ...flour, allergens: ['gluten', 'milk'] });
  });

  it('deletes an unused ingredient after confirmation', () => {
    const { fixture, element } = createTab();
    spyOn(window, 'confirm').and.returnValue(true);

    (element.querySelector('td .link-button') as HTMLButtonElement).click();
    http.expectOne({ url: `${URL}/i2`, method: 'DELETE' }).flush(null);
    fixture.detectChanges();

    expect(element.textContent).not.toContain('Dark chocolate');
  });
});
