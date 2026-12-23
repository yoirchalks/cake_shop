import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideTranslateService, TranslateLoader } from '@ngx-translate/core';
import { of } from 'rxjs';
import { AUTH_URL } from '../../shared/services/auth.service';
import { ForgotPassword } from './forgot-password';

const EMAIL = 'customer@example.com';
const PASSWORD = 'NewPassw0rd!';

describe('ForgotPassword', () => {
  let http: HttpTestingController;
  let fixture: ComponentFixture<ForgotPassword>;
  let element: HTMLElement;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ForgotPassword],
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
    fixture = TestBed.createComponent(ForgotPassword);
    fixture.detectChanges();
    element = fixture.nativeElement as HTMLElement;
  });

  afterEach(() => http.verify());

  function type(selector: string, value: string): void {
    const input = element.querySelector(selector) as HTMLInputElement;
    input.value = value;
    input.dispatchEvent(new Event('input'));
  }

  function submit(): void {
    element.querySelector('form')?.dispatchEvent(new Event('submit'));
    fixture.detectChanges();
  }

  function requestCode(): void {
    type('input[type=email]', EMAIL);
    submit();
    const request = http.expectOne(`${AUTH_URL}/forgot-password`);
    expect(request.request.body).toEqual({ email: EMAIL });
    request.flush(null, { status: 204, statusText: 'No Content' });
    fixture.detectChanges();
  }

  function fillReset(code: string, password: string, confirm: string): void {
    type('input[autocomplete=one-time-code]', code);
    const [newPassword, confirmPassword] = Array.from(
      element.querySelectorAll<HTMLInputElement>('input[type=password]'),
    );
    for (const [input, value] of [
      [newPassword, password],
      [confirmPassword, confirm],
    ] as const) {
      input.value = value;
      input.dispatchEvent(new Event('input'));
    }
  }

  it('does not request a code for an invalid email', () => {
    type('input[type=email]', 'not-an-email');
    submit();

    expect(element.querySelector('#forgot-email-error')).not.toBeNull();
  });

  it('moves to the reset step after the code is sent', () => {
    requestCode();

    expect(element.querySelector('input[autocomplete=one-time-code]')).not.toBeNull();
    expect(element.textContent).toContain(EMAIL);
  });

  it('does not reset with a malformed code or mismatched passwords', () => {
    requestCode();
    fillReset('12ab', PASSWORD, 'Different1!');
    submit();

    expect(element.querySelector('#forgot-code-error')).not.toBeNull();
    expect(element.querySelector('#forgot-confirmPassword-error')).not.toBeNull();
  });

  it('resets the password and shows the done step', () => {
    requestCode();
    fillReset('123456', PASSWORD, PASSWORD);
    submit();

    const request = http.expectOne(`${AUTH_URL}/reset-password`);
    expect(request.request.body).toEqual({ email: EMAIL, code: '123456', newPassword: PASSWORD });
    request.flush(null, { status: 204, statusText: 'No Content' });
    fixture.detectChanges();

    expect(element.querySelector('#forgot-done-title')).not.toBeNull();
  });

  it('shows an error for an invalid or expired code', () => {
    requestCode();
    fillReset('123456', PASSWORD, PASSWORD);
    submit();

    http
      .expectOne(`${AUTH_URL}/reset-password`)
      .flush({ code: 'INVALID_CODE' }, { status: 400, statusText: 'Bad Request' });
    fixture.detectChanges();

    expect(element.querySelector('[role=alert]')?.textContent).toContain(
      'FORGOT_PASSWORD.ERRORS.INVALID_CODE',
    );
  });

  it('does not reset with a password containing the email name', () => {
    requestCode();
    fillReset('123456', 'Customer1!', 'Customer1!');
    submit();

    expect(element.querySelector('#forgot-password-error')?.textContent).toContain(
      'SIGNUP.ERRORS.PASSWORD_PERSONAL',
    );
  });

  it('shows the personal-info error when the server rejects the password', () => {
    requestCode();
    fillReset('123456', PASSWORD, PASSWORD);
    submit();

    http
      .expectOne(`${AUTH_URL}/reset-password`)
      .flush({ code: 'PASSWORD_PERSONAL_INFO' }, { status: 400, statusText: 'Bad Request' });
    fixture.detectChanges();

    expect(element.querySelector('[role=alert]')?.textContent).toContain(
      'SIGNUP.ERRORS.PASSWORD_PERSONAL',
    );
  });

  it('ticks the password rules as they are met', () => {
    requestCode();
    fillReset('', 'abcdefgh', '');
    fixture.detectChanges();
    expect(element.querySelectorAll('app-password-rules li.met').length).toBe(3);

    fillReset('', PASSWORD, '');
    fixture.detectChanges();
    expect(element.querySelectorAll('app-password-rules li:not(.met)').length).toBe(0);
  });

  it('shows and hides the new password', () => {
    requestCode();
    const input = element.querySelector<HTMLInputElement>('#forgot-password');
    const toggle = element.querySelector<HTMLButtonElement>('app-password-field button');

    toggle?.click();
    fixture.detectChanges();
    expect(input?.type).toBe('text');
    expect(toggle?.getAttribute('aria-pressed')).toBe('true');

    toggle?.click();
    fixture.detectChanges();
    expect(input?.type).toBe('password');
  });
});
