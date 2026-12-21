import { TestBed } from '@angular/core/testing';
import { provideTranslateService, TranslateLoader } from '@ngx-translate/core';
import { of } from 'rxjs';
import { AdminCatalogService } from '../../admin-catalog.service';
import { RecipeCard } from './recipe-card';

describe('RecipeCard', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [RecipeCard],
      providers: [
        provideTranslateService({
          loader: () => ({ getTranslation: () => of({}) }) satisfies TranslateLoader,
        }),
      ],
    }).compileComponents();
  });

  function createCard() {
    const catalog = TestBed.inject(AdminCatalogService);
    const fixture = TestBed.createComponent(RecipeCard);
    fixture.componentRef.setInput('product', catalog.products()[1]);
    fixture.detectChanges();
    return { catalog, fixture, productId: catalog.products()[1].id };
  }

  it('adds a bilingual ingredient with a kitchen measure', () => {
    const { catalog, fixture, productId } = createCard();

    fixture.componentInstance['form'].setValue({
      nameEn: 'Sugar',
      nameHe: 'סוכר',
      quantity: 1.5,
      unit: 'cup',
      gramsPerCup: 200,
    });
    fixture.componentInstance['addIngredient']();
    fixture.detectChanges();

    expect(catalog.recipes()[productId]).toEqual([
      { nameEn: 'Sugar', nameHe: 'סוכר', quantity: 1.5, unit: 'cup', gramsPerCup: 200 },
    ]);
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('סוכר');
    expect(fixture.componentInstance['ingredients']()[0].grams).toBe(300);
  });

  it('prefills Hebrew name and density for a common ingredient', () => {
    const { fixture } = createCard();
    const form = fixture.componentInstance['form'];

    form.controls.nameEn.setValue('all-purpose flour');
    fixture.componentInstance['fillKnownIngredient']();

    expect(form.controls.nameHe.value).toBe('קמח לבן');
    expect(form.controls.gramsPerCup.value).toBe(122);
  });

  it('rejects a duplicate ingredient and a non-positive quantity', () => {
    const { catalog, fixture, productId } = createCard();
    const form = fixture.componentInstance['form'];

    form.setValue({ nameEn: 'Butter', nameHe: 'חמאה', quantity: 0, unit: 'g', gramsPerCup: null });
    fixture.componentInstance['addIngredient']();
    expect(catalog.recipes()[productId]).toBeUndefined();

    form.setValue({ nameEn: 'Butter', nameHe: 'חמאה', quantity: 4, unit: 'oz', gramsPerCup: null });
    fixture.componentInstance['addIngredient']();
    form.setValue({
      nameEn: 'butter',
      nameHe: 'חמאה',
      quantity: 100,
      unit: 'g',
      gramsPerCup: null,
    });
    fixture.componentInstance['addIngredient']();

    expect(catalog.recipes()[productId].length).toBe(1);
    expect(fixture.componentInstance['duplicateError']()).toBe(true);
  });

  it('removes an ingredient', () => {
    const { catalog, fixture, productId } = createCard();
    catalog.addIngredient(productId, {
      nameEn: 'Egg',
      nameHe: 'ביצה',
      gramsPerCup: null,
      quantity: 3,
      unit: 'piece',
    });
    fixture.detectChanges();

    (fixture.nativeElement.querySelector('td.actions button') as HTMLButtonElement).click();

    expect(catalog.recipes()[productId]).toEqual([]);
  });
});
