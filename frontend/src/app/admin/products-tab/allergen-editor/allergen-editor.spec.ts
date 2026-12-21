import { TestBed } from '@angular/core/testing';
import { provideTranslateService, TranslateLoader } from '@ngx-translate/core';
import { of } from 'rxjs';
import { emptyAllergens } from '../allergen-settings';
import { AllergenEditor } from './allergen-editor';

describe('AllergenEditor', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AllergenEditor],
      providers: [
        provideTranslateService({
          loader: () => ({ getTranslation: () => of({}) }) satisfies TranslateLoader,
        }),
      ],
    }).compileComponents();
  });

  it('starts an override from the recipe allergens and lets the admin adjust it', () => {
    const fixture = TestBed.createComponent(AllergenEditor);
    fixture.componentRef.setInput('settings', emptyAllergens());
    fixture.componentRef.setInput('deduced', ['eggs', 'milk']);
    fixture.detectChanges();
    const element = fixture.nativeElement as HTMLElement;
    const checkboxes = () =>
      Array.from(element.querySelectorAll<HTMLInputElement>('input[type="checkbox"]'));

    expect(checkboxes().length).toBe(1);
    checkboxes()[0].click();
    fixture.detectChanges();
    expect(fixture.componentInstance.settings().overrideAllergens).toEqual(['eggs', 'milk']);

    // [override, gluten, eggs, ...]: tick gluten, untick eggs.
    checkboxes()[1].click();
    checkboxes()[2].click();
    fixture.detectChanges();
    expect(fixture.componentInstance.settings().overrideAllergens).toEqual(['gluten', 'milk']);
  });
});
