import { TestBed } from '@angular/core/testing';
import { provideTranslateService, TranslateLoader } from '@ngx-translate/core';
import { of } from 'rxjs';
import { AdminCatalogService } from '../admin-catalog.service';
import { IngredientsTab } from './ingredients-tab';

describe('IngredientsTab', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [IngredientsTab],
      providers: [
        provideTranslateService({
          loader: () => ({ getTranslation: () => of({}) }) satisfies TranslateLoader,
        }),
      ],
    }).compileComponents();
  });

  function createTab() {
    const catalog = TestBed.inject(AdminCatalogService);
    catalog.addIngredient(catalog.products()[1].id, {
      nameEn: 'vanilla extract',
      nameHe: 'תמצית וניל',
      quantity: 2,
      unit: 'tsp',
    });
    const fixture = TestBed.createComponent(IngredientsTab);
    fixture.detectChanges();
    const element = fixture.nativeElement as HTMLElement;
    return { catalog, fixture, element };
  }

  function densityInput(element: HTMLElement, row: number): HTMLInputElement {
    return element.querySelectorAll<HTMLInputElement>('tbody input')[row];
  }

  it('lists each ingredient used across recipes once', () => {
    const { catalog, element } = createTab();

    expect(catalog.usedIngredients().map((ingredient) => ingredient.nameEn)).toEqual([
      'All-purpose flour',
      'Dark chocolate',
      'Vanilla extract',
    ]);
    expect(catalog.usedIngredients()[2].recipeCount).toBe(2);
    expect(densityInput(element, 0).value).toBe('122');
    expect(densityInput(element, 1).value).toBe('');
    expect(densityInput(element, 2).value).toBe('4.73');
  });

  it('converts grams for the chosen measure to grams per cup', () => {
    const { catalog, fixture, element } = createTab();
    const select = element.querySelectorAll<HTMLSelectElement>('tbody select')[1];

    select.value = 'tbsp';
    select.dispatchEvent(new Event('change'));
    fixture.detectChanges();

    const input = densityInput(element, 1);
    input.value = '10';
    input.dispatchEvent(new Event('change'));
    expect(catalog.densityOf('Dark chocolate')).toBe(160);

    fixture.detectChanges();
    expect(input.value).toBe('10');
  });

  it('sets, clears and rejects invalid densities', () => {
    const { catalog, element } = createTab();
    const input = densityInput(element, 1);

    input.value = '150';
    input.dispatchEvent(new Event('change'));
    expect(catalog.densityOf('Dark chocolate')).toBe(150);

    input.value = '-5';
    input.dispatchEvent(new Event('change'));
    expect(catalog.densityOf('Dark chocolate')).toBe(150);
    expect(input.value).toBe('150');

    input.value = '';
    input.dispatchEvent(new Event('change'));
    expect(catalog.densityOf('Dark chocolate')).toBeNull();
  });
});
