import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideTranslateService, TranslateLoader } from '@ngx-translate/core';
import { of } from 'rxjs';
import { API_BASE_URL } from '../shared/api';
import { Admin } from './admin';

describe('Admin', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Admin],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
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

  it('shows the next upcoming Friday from the schedule', () => {
    const fixture = TestBed.createComponent(Admin);
    fixture.detectChanges();
    const element = fixture.nativeElement as HTMLElement;

    expect(element.querySelector('.admin-date')).toBeNull();

    TestBed.inject(HttpTestingController)
      .expectOne(`${API_BASE_URL}/schedule/fridays`)
      .flush([
        { date: '2027-01-01', cutoffAt: '', hebrewDate: { en: '', he: '' }, parasha: { en: '', he: '' } },
        { date: '2027-01-08', cutoffAt: '', hebrewDate: { en: '', he: '' }, parasha: { en: '', he: '' } },
      ]);
    fixture.detectChanges();

    expect(element.querySelector('.admin-date')?.textContent).toContain('1 January 2027');
  });
});
