import { HttpErrorResponse, HttpStatusCode } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';
import { finalize } from 'rxjs';
import { AuthService } from '../../shared/services/auth.service';

type LoginField = 'email' | 'password';

function loginErrorKey(error: unknown): string {
  if (error instanceof HttpErrorResponse) {
    if (error.status === HttpStatusCode.Unauthorized) return 'LOGIN.ERRORS.INVALID_CREDENTIALS';
    if (error.status === HttpStatusCode.TooManyRequests) return 'LOGIN.ERRORS.TOO_MANY_ATTEMPTS';
  }
  return 'LOGIN.ERRORS.GENERIC';
}

@Component({
  selector: 'app-login',
  imports: [ReactiveFormsModule, TranslatePipe],
  templateUrl: './login.html',
  styleUrl: './login.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Login {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  protected readonly form = inject(NonNullableFormBuilder).group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', Validators.required],
  });
  protected readonly submitting = signal(false);
  protected readonly errorKey = signal<string | null>(null);

  protected fieldErrorKey(field: LoginField): string | null {
    const control = this.form.controls[field];
    if (!control.touched || control.valid) return null;
    if (control.hasError('required')) {
      return field === 'email' ? 'LOGIN.ERRORS.EMAIL_REQUIRED' : 'LOGIN.ERRORS.PASSWORD_REQUIRED';
    }
    return 'LOGIN.ERRORS.EMAIL_INVALID';
  }

  protected submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.submitting.set(true);
    this.errorKey.set(null);
    const { email, password } = this.form.getRawValue();
    this.auth
      .login(email, password)
      .pipe(finalize(() => this.submitting.set(false)))
      .subscribe({
        next: (user) => {
          if (user.role === 'admin') {
            void this.router.navigateByUrl('/admin');
            return;
          }
          this.auth.logout().subscribe();
          this.errorKey.set('LOGIN.ERRORS.NOT_ADMIN');
        },
        error: (error: unknown) => this.errorKey.set(loginErrorKey(error)),
      });
  }
}
