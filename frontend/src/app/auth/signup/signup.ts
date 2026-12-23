import { HttpErrorResponse, HttpStatusCode } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { finalize } from 'rxjs';
import { AuthService } from '../../shared/services/auth.service';
import {
  MAX_EMAIL_LENGTH,
  MAX_NAME_LENGTH,
  MAX_PASSWORD_LENGTH,
  MIN_PASSWORD_LENGTH,
  PHONE_PATTERN,
  passwordComplexity,
  passwordNotPersonal,
  passwordsMatch,
} from '../auth-validators';
import { PasswordField } from '../password-field/password-field';
import { PasswordRules } from '../password-rules/password-rules';

type SignupField = 'fullName' | 'email' | 'phone' | 'password' | 'confirmPassword';

const CONTROL_ERROR_KEYS: Record<SignupField, [error: string, key: string][]> = {
  fullName: [
    ['required', 'SIGNUP.ERRORS.NAME_REQUIRED'],
    ['maxlength', 'SIGNUP.ERRORS.NAME_TOO_LONG'],
  ],
  email: [
    ['required', 'LOGIN.ERRORS.EMAIL_REQUIRED'],
    ['email', 'LOGIN.ERRORS.EMAIL_INVALID'],
    ['maxlength', 'LOGIN.ERRORS.EMAIL_INVALID'],
  ],
  phone: [['pattern', 'SIGNUP.ERRORS.PHONE_INVALID']],
  password: [
    ['required', 'LOGIN.ERRORS.PASSWORD_REQUIRED'],
    ['minlength', 'SIGNUP.ERRORS.PASSWORD_TOO_SHORT'],
    ['maxlength', 'SIGNUP.ERRORS.PASSWORD_TOO_LONG'],
    ['complexity', 'SIGNUP.ERRORS.PASSWORD_COMPLEXITY'],
  ],
  confirmPassword: [['required', 'SIGNUP.ERRORS.CONFIRM_REQUIRED']],
};

const GROUP_ERROR_KEYS: Partial<Record<SignupField, [error: string, key: string]>> = {
  password: ['personalInfo', 'SIGNUP.ERRORS.PASSWORD_PERSONAL'],
  confirmPassword: ['mismatch', 'SIGNUP.ERRORS.PASSWORD_MISMATCH'],
};

function signupErrorKey(error: unknown): string {
  if (error instanceof HttpErrorResponse) {
    if (error.status === HttpStatusCode.Conflict) return 'SIGNUP.ERRORS.EMAIL_TAKEN';
    if (error.status === HttpStatusCode.BadRequest) return 'SIGNUP.ERRORS.INVALID_DETAILS';
    if (error.status === HttpStatusCode.TooManyRequests) return 'LOGIN.ERRORS.TOO_MANY_ATTEMPTS';
  }
  return 'SIGNUP.ERRORS.GENERIC';
}

@Component({
  selector: 'app-signup',
  imports: [ReactiveFormsModule, RouterLink, TranslatePipe, PasswordField, PasswordRules],
  templateUrl: './signup.html',
  styleUrl: '../auth-form.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Signup {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly translate = inject(TranslateService);

  protected readonly form = inject(NonNullableFormBuilder).group(
    {
      fullName: ['', [Validators.required, Validators.maxLength(MAX_NAME_LENGTH)]],
      email: ['', [Validators.required, Validators.email, Validators.maxLength(MAX_EMAIL_LENGTH)]],
      phone: ['', Validators.pattern(PHONE_PATTERN)],
      password: [
        '',
        [
          Validators.required,
          Validators.minLength(MIN_PASSWORD_LENGTH),
          Validators.maxLength(MAX_PASSWORD_LENGTH),
          passwordComplexity,
        ],
      ],
      confirmPassword: ['', Validators.required],
    },
    { validators: [passwordNotPersonal, passwordsMatch] },
  );
  protected readonly submitting = signal(false);
  protected readonly errorKey = signal<string | null>(null);

  protected fieldErrorKey(field: SignupField): string | null {
    const control = this.form.controls[field];
    if (!control.touched) return null;
    const controlError = CONTROL_ERROR_KEYS[field].find(([error]) => control.hasError(error));
    if (controlError) return controlError[1];
    const groupError = GROUP_ERROR_KEYS[field];
    return groupError && this.form.hasError(groupError[0]) ? groupError[1] : null;
  }

  protected submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.submitting.set(true);
    this.errorKey.set(null);
    const { fullName, email, phone, password } = this.form.getRawValue();
    this.auth
      .signup({
        fullName: fullName.trim(),
        email,
        password,
        phone: phone.trim() || undefined,
        locale: this.translate.getCurrentLang() === 'he' ? 'he' : 'en',
      })
      .pipe(finalize(() => this.submitting.set(false)))
      .subscribe({
        next: () => void this.router.navigateByUrl('/'),
        error: (error: unknown) => this.errorKey.set(signupErrorKey(error)),
      });
  }
}
