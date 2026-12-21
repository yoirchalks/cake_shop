import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { provideTranslateService, TranslateLoader } from '@ngx-translate/core';
import { of } from 'rxjs';
import { AUTH_URL, AuthUser } from '../../shared/services/auth.service';
import { Login } from './login';

const ADMIN: AuthUser = {
  id: 'u1',
  email: 'admin@example.com',
  fullName: 'Admin',
  phone: null,
  role: 'admin',
  locale: 'en',
};

describe('Login', () => {
  let http: HttpTestingController;
  let element: HTMLElement;
  let submit: () => void;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Login],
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
    const fixture = TestBed.createComponent(Login);
    fixture.detectChanges();
    element = fixture.nativeElement as HTMLElement;
    submit = () => {
      element.querySelector('form')?.dispatchEvent(new Event('submit'));
      fixture.detectChanges();
    };
  });

  function fill(email: string, password: string): void {
    for (const [selector, value] of [
      ['input[type=email]', email],
      ['input[type=password]', password],
    ]) {
      const input = element.querySelector(selector) as HTMLInputElement;
      input.value = value;
      input.dispatchEvent(new Event('input'));
    }
  }

  afterEach(() => http.verify());

  it('does not send a request for an invalid form', () => {
    fill('not-an-email', '');
    submit();

    expect(element.querySelector('#login-email-error')).not.toBeNull();
    expect(element.querySelector('#login-password-error')).not.toBeNull();
  });

  it('navigates to the admin page after an admin logs in', () => {
    const navigate = spyOn(TestBed.inject(Router), 'navigateByUrl').and.resolveTo(true);
    fill(ADMIN.email, 'secret');
    submit();

    const request = http.expectOne(`${AUTH_URL}/login`);
    expect(request.request.withCredentials).toBeTrue();
    request.flush({ user: ADMIN, token: 'token' });

    expect(navigate).toHaveBeenCalledWith('/admin');
  });

  it('rejects a customer account and ends its session', () => {
    fill('customer@example.com', 'secret');
    submit();

    http.expectOne(`${AUTH_URL}/login`).flush({ user: { ...ADMIN, role: 'customer' }, token: 'token' });
    http.expectOne(`${AUTH_URL}/logout`).flush(null);
    TestBed.tick();

    expect(element.querySelector('[role=alert]')?.textContent).toContain('LOGIN.ERRORS.NOT_ADMIN');
  });

  it('shows an error for wrong credentials', () => {
    fill(ADMIN.email, 'wrong');
    submit();

    http
      .expectOne(`${AUTH_URL}/login`)
      .flush({ code: 'INVALID_CREDENTIALS' }, { status: 401, statusText: 'Unauthorized' });
    TestBed.tick();

    expect(element.querySelector('[role=alert]')?.textContent).toContain(
      'LOGIN.ERRORS.INVALID_CREDENTIALS',
    );
  });
});
