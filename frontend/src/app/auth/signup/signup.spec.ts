import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { provideTranslateService, TranslateLoader } from '@ngx-translate/core';
import { of } from 'rxjs';
import { AUTH_URL } from '../../shared/services/auth.service';
import { Signup } from './signup';

interface SignupValues {
  fullName: string;
  email: string;
  phone: string;
  password: string;
  confirmPassword: string;
}

const VALID: SignupValues = {
  fullName: 'Dana Levi',
  email: 'dana@example.com',
  phone: '',
  password: 'Sweet-Cake9',
  confirmPassword: 'Sweet-Cake9',
};

describe('Signup', () => {
  let http: HttpTestingController;
  let element: HTMLElement;
  let submit: () => void;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Signup],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([]),
        provideTranslateService({
          loader: () => ({ getTranslation: () => of({}) }) satisfies TranslateLoader,
        }),
      ],
    }).compileComponents();

    http = TestBed.inject(HttpTestingController);
    const fixture = TestBed.createComponent(Signup);
    fixture.detectChanges();
    element = fixture.nativeElement as HTMLElement;
    submit = () => {
      element.querySelector('form')?.dispatchEvent(new Event('submit'));
      fixture.detectChanges();
    };
  });

  afterEach(() => http.verify());

  function fill(values: SignupValues): void {
    for (const [name, value] of Object.entries(values)) {
      const input = element.querySelector(`[formControlName=${name}]`) as HTMLInputElement;
      input.value = value;
      input.dispatchEvent(new Event('input'));
    }
  }

  function errorText(field: keyof SignupValues): string | undefined {
    return element.querySelector(`#signup-${field}-error`)?.textContent?.trim();
  }

  it('blocks weak, personal, and mismatched passwords without a request', () => {
    fill({ ...VALID, password: 'alllowercase', confirmPassword: 'other' });
    submit();
    expect(errorText('password')).toBe('SIGNUP.ERRORS.PASSWORD_COMPLEXITY');
    expect(errorText('confirmPassword')).toBe('SIGNUP.ERRORS.PASSWORD_MISMATCH');

    fill({ ...VALID, password: 'Dana-1234', confirmPassword: 'Dana-1234' });
    submit();
    expect(errorText('password')).toBe('SIGNUP.ERRORS.PASSWORD_PERSONAL');
  });

  it('creates the account and returns to the shop', () => {
    const navigate = spyOn(TestBed.inject(Router), 'navigateByUrl').and.resolveTo(true);
    fill(VALID);
    submit();

    const request = http.expectOne(`${AUTH_URL}/signup`);
    expect(request.request.withCredentials).toBeTrue();
    expect(request.request.body).toEqual({
      fullName: 'Dana Levi',
      email: 'dana@example.com',
      password: 'Sweet-Cake9',
      phone: undefined,
      locale: 'en',
    });
    request.flush({ user: { role: 'customer' }, token: 'token' });

    expect(navigate).toHaveBeenCalledWith('/');
  });

  it('shows an error when the email is already registered', () => {
    fill(VALID);
    submit();

    http
      .expectOne(`${AUTH_URL}/signup`)
      .flush({ code: 'EMAIL_TAKEN' }, { status: 409, statusText: 'Conflict' });
    TestBed.tick();

    expect(element.querySelector('[role=alert]')?.textContent).toContain(
      'SIGNUP.ERRORS.EMAIL_TAKEN',
    );
  });
});
