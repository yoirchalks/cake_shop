import { TestBed } from '@angular/core/testing';
import { provideTranslateService, TranslateLoader } from '@ngx-translate/core';
import { of } from 'rxjs';
import { Admin } from './admin';

describe('Admin', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Admin],
      providers: [
        provideTranslateService({
          loader: () => ({ getTranslation: () => of({}) }) satisfies TranslateLoader,
        }),
      ],
    }).compileComponents();
  });

  it('switches to products and adds a bilingual product', () => {
    const fixture = TestBed.createComponent(Admin);
    fixture.detectChanges();
    const element = fixture.nativeElement as HTMLElement;

    const productsTab = element.querySelector('#tab-products') as HTMLButtonElement;
    productsTab.click();
    fixture.detectChanges();

    fixture.componentInstance['productDraft'] = {
      nameEn: 'Test Cake',
      nameHe: 'עוגת בדיקה',
      size: '20 cm',
      price: 150,
    };
    fixture.componentInstance['addProduct']();
    fixture.detectChanges();

    expect(element.textContent).toContain('Test Cake');
    expect(element.textContent).toContain('עוגת בדיקה');
  });
});
