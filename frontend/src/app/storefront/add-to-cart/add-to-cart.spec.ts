import { TestBed } from '@angular/core/testing';
import { provideTranslateService, TranslateLoader } from '@ngx-translate/core';
import { of } from 'rxjs';
import { Product } from '../../shared/models/order';
import { AddToCart } from './add-to-cart';

const cake: Product = {
  id: 'a',
  slug: 'a',
  name: { en: 'Cake', he: 'עוגה' },
  description: { en: '', he: '' },
  allergens: [],
  allergenNote: null,
  imageUrl: '',
  imageUrls: [],
  fixedSize: '20 cm',
  priceNis: 100,
  freezerPriceNis: 83,
  freezerStock: 0,
  featured: false,
  category: { id: 'other', name: { en: 'Other', he: 'אחר' } },
  tags: [],
};

describe('AddToCart', () => {
  it('shows a checkmark after adding, then leaves the quantity stepper', async () => {
    localStorage.clear();
    await TestBed.configureTestingModule({
      imports: [AddToCart],
      providers: [
        provideTranslateService({
          loader: () => ({ getTranslation: () => of({}) }) satisfies TranslateLoader,
        }),
      ],
    }).compileComponents();
    const fixture = TestBed.createComponent(AddToCart);
    fixture.componentRef.setInput('product', cake);
    fixture.detectChanges();
    const element = fixture.nativeElement as HTMLElement;

    (element.querySelector('.add') as HTMLButtonElement).click();
    fixture.detectChanges();
    expect(element.querySelector('.added')).not.toBeNull();

    element.querySelector('.added')?.dispatchEvent(new Event('animationend'));
    fixture.detectChanges();
    expect(element.querySelector('.added')).toBeNull();
    expect(element.querySelector('app-quantity-stepper')).not.toBeNull();
  });
});
