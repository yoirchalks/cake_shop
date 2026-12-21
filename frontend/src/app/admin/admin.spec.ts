import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideTranslateService, TranslateLoader } from '@ngx-translate/core';
import { of } from 'rxjs';
import { Admin } from './admin';

describe('Admin', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Admin],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([]),
        provideTranslateService({
          loader: () => ({ getTranslation: () => of({}) }) satisfies TranslateLoader,
        }),
      ],
    }).compileComponents();
  });

  it('shows the selected tab panel', () => {
    const fixture = TestBed.createComponent(Admin);
    fixture.detectChanges();
    const element = fixture.nativeElement as HTMLElement;

    expect(element.querySelector('app-orders-tab')).not.toBeNull();

    (element.querySelector('#tab-products') as HTMLButtonElement).click();
    fixture.detectChanges();

    expect(element.querySelector('app-orders-tab')).toBeNull();
    expect(element.querySelector('app-products-tab #panel-products')).not.toBeNull();
    expect(element.querySelector('#tab-products')?.getAttribute('aria-selected')).toBe('true');
  });
});
