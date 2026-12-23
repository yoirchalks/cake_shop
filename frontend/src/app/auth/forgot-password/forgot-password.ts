import { HttpErrorResponse, HttpStatusCode } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';
import { finalize } from 'rxjs';
import { apiErrorCode } from '../../shared/api-error';
import { AuthService } from '../../shared/services/auth.service';
import {
  MAX_EMAIL_LENGTH,
  MAX_PASSWORD_LENGTH,
  MIN_PASSWORD_LENGTH,
  passwordComplexity,
  passwordExcludesEmail,
  passwordsMatch,
} from '../auth-validators';
import { PasswordField } from '../password-field/password-field';
import { PasswordRules } from '../password-rules/password-rules';

type Step = 'request' | 'reset' | 'done';
type ResetField = 'code' | 'password' | 'confirmPassword';

const CODE_PATTERN = /^\d{6}$/;

const RESET_ERROR_KEYS: Record<ResetField, [error: string, key: string][]> = {
  code: [
    ['required', 'FORGOT_PASSWORD.ERRORS.CODE_REQUIRED'],
    ['pattern', 'FORGOT_PASSWORD.ERRORS.CODE_FORMAT'],
  ],
  password: [
    ['required', 'LOGIN.ERRORS.PASSWORD_REQUIRED'],
    ['minlength', 'SIGNUP.ERRORS.PASSWORD_TOO_SHORT'],
    ['maxlength', 'SIGNUP.ERRORS.PASSWORD_TOO_LONG'],
    ['complexity', 'SIGNUP.ERRORS.PASSWORD_COMPLEXITY'],
    ['personalInfo', 'SIGNUP.ERRORS.PASSWORD_PERSONAL'],
  ],
  confirmPassword: [['required', 'SIGNUP.ERRORS.CONFIRM_REQUIRED']],
};

function recoveryErrorKey(error: unknown, badRequestKey: string): string {
  if (apiErrorCode(error) === 'PASSWORD_PERSONAL_INFO') return 'SIGNUP.ERRORS.PASSWORD_PERSONAL';
  if (error instanceof HttpErrorResponse) {
    if (error.status === HttpStatusCode.BadRequest) return badRequestKey;
    if (error.status === HttpStatusCode.TooManyRequests) return 'LOGIN.ERRORS.TOO_MANY_ATTEMPTS';
  }
  return 'FORGOT_PASSWORD.ERRORS.GENERIC';
}

@Component({
  selector: 'app-forgot-password',
  imports: [ReactiveFormsModule, RouterLink, TranslatePipe, PasswordField, PasswordRules],
  templateUrl: './forgot-password.html',
  styleUrl: '../auth-form.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ForgotPassword {
  private readonly auth = inject(AuthService);
  private readonly formBuilder = inject(NonNullableFormBuilder);

  protected readonly emailForm = this.formBuilder.group({
    email: ['', [Validators.required, Validators.email, Validators.maxLength(MAX_EMAIL_LENGTH)]],
  });
  protected readonly resetForm = this.formBuilder.group(
    {
      code: ['', [Validators.required, Validators.pattern(CODE_PATTERN)]],
      password: [
        '',
        [
          Validators.required,
          Validators.minLength(MIN_PASSWORD_LENGTH),
          Validators.maxLength(MAX_PASSWORD_LENGTH),
          passwordComplexity,
          passwordExcludesEmail(() => this.email()),
        ],
      ],
      confirmPassword: ['', Validators.required],
    },
    { validators: passwordsMatch },
  );
  protected readonly step = signal<Step>('request');
  protected readonly email = signal('');
  protected readonly submitting = signal(false);
  protected readonly errorKey = signal<string | null>(null);
  protected readonly codeResent = signal(false);

  protected emailErrorKey(): string | null {
    const control = this.emailForm.controls.email;
    if (!control.touched || control.valid) return null;
    return control.hasError('required') ? 'LOGIN.ERRORS.EMAIL_REQUIRED' : 'LOGIN.ERRORS.EMAIL_INVALID';
  }

  protected resetErrorKey(field: ResetField): string | null {
    const control = this.resetForm.controls[field];
    if (!control.touched) return null;
    const controlError = RESET_ERROR_KEYS[field].find(([error]) => control.hasError(error));
    if (controlError) return controlError[1];
    return field === 'confirmPassword' && this.resetForm.hasError('mismatch')
      ? 'SIGNUP.ERRORS.PASSWORD_MISMATCH'
      : null;
  }

  protected requestCode(): void {
    if (this.emailForm.invalid) {
      this.emailForm.markAllAsTouched();
      return;
    }
    this.sendCode(this.emailForm.getRawValue().email, () => {
      this.resetForm.reset();
      this.step.set('reset');
    });
  }

  protected resendCode(): void {
    this.sendCode(this.email(), () => this.codeResent.set(true));
  }

  protected changeEmail(): void {
    this.errorKey.set(null);
    this.codeResent.set(false);
    this.step.set('request');
  }

  protected resetPassword(): void {
    if (this.resetForm.invalid) {
      this.resetForm.markAllAsTouched();
      return;
    }

    this.submitting.set(true);
    this.errorKey.set(null);
    this.codeResent.set(false);
    const { code, password } = this.resetForm.getRawValue();
    this.auth
      .resetPassword(this.email(), code, password)
      .pipe(finalize(() => this.submitting.set(false)))
      .subscribe({
        next: () => this.step.set('done'),
        error: (error: unknown) =>
          this.errorKey.set(recoveryErrorKey(error, 'FORGOT_PASSWORD.ERRORS.INVALID_CODE')),
      });
  }

  private sendCode(email: string, onSent: () => void): void {
    this.submitting.set(true);
    this.errorKey.set(null);
    this.codeResent.set(false);
    this.auth
      .requestPasswordReset(email)
      .pipe(finalize(() => this.submitting.set(false)))
      .subscribe({
        next: () => {
          this.email.set(email);
          onSent();
        },
        error: (error: unknown) =>
          this.errorKey.set(recoveryErrorKey(error, 'LOGIN.ERRORS.EMAIL_INVALID')),
      });
  }
}
