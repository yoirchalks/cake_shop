import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideTranslateService, TranslateLoader } from '@ngx-translate/core';
import { of } from 'rxjs';
import { API_BASE_URL } from '../../../shared/api';
import { Ingredient } from '../../ingredients.service';
import { AdminProduct } from '../../products-tab/admin-products.service';
import { RecipeLine } from '../../recipes.service';
import { RecipeCard } from './recipe-card';

const INGREDIENTS_URL = `${API_BASE_URL}/admin/ingredients`;
const RECIPE_URL = `${API_BASE_URL}/admin/products/p1/recipe`;

const product: AdminProduct = {
  id: 'p1',
  slug: 'berry',
  name: { en: 'Vanilla Berry Cake', he: 'עוגת וניל ופירות יער' },
  description: { en: 'd', he: 'ד' },
  ingredients: { en: '', he: '' },
  allergens: [],
  allergenNote: null,
  imageUrl: '/img.png',
  imageUrls: ['/img.png'],
  fixedSize: 'Ø24×6 cm',
  priceNis: 200,
  regularPriceNis: 200,
  inFreezer: false,
  category: { id: 'other', name: { en: 'Other', he: 'אחר' } },
  tags: [],
  active: true,
  featured: false,
  deducedAllergens: [],
  allergenOverride: false,
  overrideAllergens: [],
};

const butter: Ingredient = {
  id: 'i1',
  name: { en: 'Butter', he: 'חמאה' },
  gramsPerCup: 229,
  allergens: ['milk'],
  recipeCount: 1,
};

const butterLine: RecipeLine = {
  ingredientId: 'i1',
  name: butter.name,
  quantity: 1,
  unit: 'cup',
};

describe('RecipeCard', () => {
  let http: HttpTestingController;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [RecipeCard],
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

  function createCard() {
    const fixture = TestBed.createComponent(RecipeCard);
    fixture.componentRef.setInput('product', product);
    fixture.detectChanges();
    http.expectOne(INGREDIENTS_URL).flush([butter]);
    http.expectOne(RECIPE_URL).flush([butterLine]);
    fixture.detectChanges();
    return { fixture, card: fixture.componentInstance };
  }

  it('shows the recipe with grams and the allergens of its ingredients', () => {
    const { fixture, card } = createCard();

    expect(card['ingredients']()[0].grams).toBe(229);
    expect(card['allergens']()).toEqual(['milk']);
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('חמאה');
  });

  it('creates a new ingredient with a known density, then saves the whole recipe', () => {
    const { card } = createCard();
    const form = card['form'];

    form.controls.nameEn.setValue('Sugar');
    card['fillKnownIngredient']();
    expect(form.controls.nameHe.value).toBe('סוכר');
    form.controls.quantity.setValue(200);
    card['addIngredient']();

    const create = http.expectOne({ url: INGREDIENTS_URL, method: 'POST' });
    expect(create.request.body).toEqual({ nameEn: 'Sugar', nameHe: 'סוכר', gramsPerCup: 201 });
    create.flush({ ...butter, id: 'i2', name: { en: 'Sugar', he: 'סוכר' }, allergens: [] });

    const save = http.expectOne({ url: RECIPE_URL, method: 'PUT' });
    expect(save.request.body).toEqual({
      lines: [
        { ingredientId: 'i1', quantity: 1, unit: 'cup' },
        { ingredientId: 'i2', quantity: 200, unit: 'g' },
      ],
    });
    save.flush([butterLine, { ...butterLine, ingredientId: 'i2', quantity: 200, unit: 'g' }]);
    expect(card['ingredients']().length).toBe(2);
    expect(form.controls.nameEn.value).toBe('');
  });

  it('rejects an ingredient already in the recipe and a non-positive quantity', () => {
    const { card } = createCard();
    const form = card['form'];

    form.setValue({ nameEn: 'Butter', nameHe: 'חמאה', quantity: 0, unit: 'g' });
    card['addIngredient']();
    expect(card['incompleteError']()).toBe(true);
    form.controls.quantity.setValue(100);
    card['addIngredient']();

    http.expectNone({ url: RECIPE_URL, method: 'PUT' });
    expect(card['duplicateError']()).toBe(true);
  });

  it('removes an ingredient by saving the recipe without it', () => {
    const { card } = createCard();

    card['removeIngredient']('i1');

    const save = http.expectOne({ url: RECIPE_URL, method: 'PUT' });
    expect(save.request.body).toEqual({ lines: [] });
    save.flush([]);
    expect(card['ingredients']()).toEqual([]);
  });

  it('updates matching ingredients and creates new ones from a scanned recipe', () => {
    const { card } = createCard();
    const onSaved = jasmine.createSpy('onSaved');

    card.applyScanned(
      {
        replace: false,
        lines: [
          { nameEn: 'butter', nameHe: 'חמאה', quantity: 200, unit: 'g' },
          { nameEn: 'Sugar', nameHe: 'סוכר', quantity: 1.5, unit: 'cup' },
        ],
      },
      onSaved,
    );

    const create = http.expectOne({ url: INGREDIENTS_URL, method: 'POST' });
    expect(create.request.body).toEqual({ nameEn: 'Sugar', nameHe: 'סוכר', gramsPerCup: 201 });
    create.flush({ ...butter, id: 'i2', name: { en: 'Sugar', he: 'סוכר' }, allergens: [] });

    const save = http.expectOne({ url: RECIPE_URL, method: 'PUT' });
    expect(save.request.body).toEqual({
      lines: [
        { ingredientId: 'i1', quantity: 200, unit: 'g' },
        { ingredientId: 'i2', quantity: 1.5, unit: 'cup' },
      ],
    });
    save.flush([]);
    expect(onSaved).toHaveBeenCalled();
  });

  it('replaces the whole recipe when the scan asks to, and keeps the scan on failure', () => {
    const { card } = createCard();
    const onSaved = jasmine.createSpy('onSaved');

    card.applyScanned(
      { replace: true, lines: [{ nameEn: 'Butter', nameHe: 'חמאה', quantity: 50, unit: 'g' }] },
      onSaved,
    );

    const save = http.expectOne({ url: RECIPE_URL, method: 'PUT' });
    expect(save.request.body).toEqual({ lines: [{ ingredientId: 'i1', quantity: 50, unit: 'g' }] });
    save.flush({ code: 'VALIDATION_ERROR' }, { status: 400, statusText: 'Bad Request' });
    expect(onSaved).not.toHaveBeenCalled();
    expect(card['saveErrorKey']()).toBe('ADMIN.RECIPES.SAVE_ERROR');
  });

  it('reuses an existing ingredient whose Hebrew name matches a mistranslated scan line', () => {
    const { card } = createCard();

    card.applyScanned(
      { replace: false, lines: [{ nameEn: 'Ghee', nameHe: 'חמאה', quantity: 100, unit: 'g' }] },
      () => undefined,
    );

    const save = http.expectOne({ url: RECIPE_URL, method: 'PUT' });
    expect(save.request.body).toEqual({
      lines: [{ ingredientId: 'i1', quantity: 100, unit: 'g' }],
    });
    save.flush([]);
  });
});
