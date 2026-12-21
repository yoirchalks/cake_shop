import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideTranslateService, TranslateLoader } from '@ngx-translate/core';
import { of } from 'rxjs';
import { App } from './app';

describe('App', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [App],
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

  it('should create the app', () => {
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    const compiled = fixture.nativeElement as HTMLElement;
    expect(fixture.componentInstance).toBeTruthy();
    expect(compiled.querySelectorAll('button').length).toBe(3);
    expect(compiled.querySelector('a[href="/login"]')).not.toBeNull();
    expect(compiled.querySelector('a[href="/signup"]')).not.toBeNull();
  });

  it('should toggle dark mode', () => {
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    const themeButton = fixture.nativeElement.querySelector(
      '.theme-toggle',
    ) as HTMLButtonElement;

    themeButton.click();
    expect(document.documentElement.classList.contains('dark')).toBeTrue();

    themeButton.click();
    expect(document.documentElement.classList.contains('dark')).toBeFalse();
  });
});
