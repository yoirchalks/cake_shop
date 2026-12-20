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
      imageUrl: 'https://example.com/test-cake.jpg',
      size: '20 cm',
      price: 150,
    };
    fixture.componentInstance['addProduct']();
    fixture.detectChanges();

    expect(element.textContent).toContain('Test Cake');
    expect(element.textContent).toContain('עוגת בדיקה');
    expect(element.querySelector('img[src="https://example.com/test-cake.jpg"]')).not.toBeNull();

    const imageInput = element.querySelector(
      'input[name="imageUrl"][type="file"][accept="image/*"]',
    );
    expect(imageInput).not.toBeNull();
  });

  it('does not add a product without an image', () => {
    const fixture = TestBed.createComponent(Admin);
    fixture.detectChanges();

    fixture.componentInstance['productDraft'] = {
      nameEn: 'Missing Image Cake',
      nameHe: 'עוגה ללא תמונה',
      imageUrl: '',
      size: '20 cm',
      price: 150,
    };
    fixture.componentInstance['addProduct']();
    fixture.detectChanges();

    expect(fixture.componentInstance['products'].map((product) => product.nameEn)).not.toContain(
      'Missing Image Cake',
    );
  });

  it('reads an image selected from the file input', async () => {
    const fixture = TestBed.createComponent(Admin);
    fixture.detectChanges();
    const element = fixture.nativeElement as HTMLElement;

    const productsTab = element.querySelector('#tab-products') as HTMLButtonElement;
    productsTab.click();
    fixture.detectChanges();

    const imageInput = element.querySelector('input[name="imageUrl"]') as HTMLInputElement;
    const file = new File(['cake'], 'cake.png', { type: 'image/png' });

    Object.defineProperty(imageInput, 'files', {
      configurable: true,
      value: [file],
    });
    imageInput.dispatchEvent(new Event('change'));
    await new Promise((resolve) => setTimeout(resolve, 50));

    expect(fixture.componentInstance['productDraft'].imageUrl).toMatch(
      /^data:image\/png;base64,/,
    );
    fixture.detectChanges();
    expect(element.querySelector('app-file-selector .file-name')?.textContent?.trim()).toBe(
      'cake.png',
    );
  });
});
