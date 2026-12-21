import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideTranslateService, TranslateLoader } from '@ngx-translate/core';
import { of } from 'rxjs';
import { API_BASE_URL } from '../../../shared/api';
import { RecipeScanResult, RecipeScanner } from './recipe-scanner';

describe('RecipeScanner', () => {
  let http: HttpTestingController;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [RecipeScanner],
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

  function scanWith(ingredients: unknown[]) {
    const fixture = TestBed.createComponent(RecipeScanner);
    const scanner = fixture.componentInstance;
    const emitted: RecipeScanResult[] = [];
    scanner.applied.subscribe((result) => emitted.push(result));
    fixture.detectChanges();

    scanner['imageBase64'].set('aW1hZ2U=');
    scanner['scan']();
    http.expectOne(`${API_BASE_URL}/recipes/scan`).flush({ ingredients });
    fixture.detectChanges();
    return { scanner, emitted };
  }

  it('emits only the selected, trimmed lines', () => {
    const { scanner, emitted } = scanWith([
      { nameEn: ' Sugar ', nameHe: 'סוכר', quantity: 1.5, unit: 'cup' },
      { nameEn: 'Salt', nameHe: 'מלח', quantity: 0.5, unit: 'tsp' },
    ]);
    scanner['lines'].at(1).controls.selected.setValue(false);

    scanner['apply']();

    expect(emitted).toEqual([
      {
        replace: false,
        lines: [{ nameEn: 'Sugar', nameHe: 'סוכר', quantity: 1.5, unit: 'cup' }],
      },
    ]);
  });

  it('blocks incomplete lines and duplicate ingredients', () => {
    const { scanner, emitted } = scanWith([
      { nameEn: 'Eggs', nameHe: 'ביצים', quantity: 3, unit: null },
      { nameEn: 'Sugar', nameHe: 'סוכר', quantity: 1, unit: 'cup' },
      { nameEn: 'sugar', nameHe: 'סוכר', quantity: 2, unit: 'tbsp' },
    ]);

    scanner['apply']();
    expect(scanner['errorKey']()).toBe('ADMIN.RECIPES.SCAN.INCOMPLETE');

    scanner['lines'].at(0).controls.unit.setValue('piece');
    scanner['apply']();
    expect(scanner['duplicateNames']()).toBe('Sugar');
    expect(emitted).toEqual([]);
  });

  it('takes the English name of a known Hebrew ingredient over the model translation', () => {
    const { scanner } = scanWith([
      { nameEn: 'baking soda', nameHe: 'חמאה', quantity: 200, unit: 'g' },
      { nameEn: 'vanilla', nameHe: 'וניל', quantity: 1, unit: 'tsp' },
    ]);

    expect(scanner['lines'].at(0).controls.nameEn.value).toBe('Butter');
    expect(scanner['lines'].at(1).controls.nameEn.value).toBe('vanilla');
  });

  it('shows a server-unreachable error when the scan request cannot connect', () => {
    const fixture = TestBed.createComponent(RecipeScanner);
    const scanner = fixture.componentInstance;
    scanner['imageBase64'].set('aW1hZ2U=');
    scanner['scan']();
    http.expectOne(`${API_BASE_URL}/recipes/scan`).error(new ProgressEvent('error'), { status: 0 });

    expect(scanner['errorKey']()).toBe('SCAN.SERVER_UNREACHABLE');
    expect(scanner['state']()).toBe('idle');
  });
});
