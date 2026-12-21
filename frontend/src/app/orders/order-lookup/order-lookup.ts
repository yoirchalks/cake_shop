import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';
import { finalize } from 'rxjs';
import { orderErrorKey } from '../../shared/api-error';
import { AuthService } from '../../shared/services/auth.service';
import { GuestOrdersService } from '../../shared/services/guest-orders.service';
import { OrdersService } from '../../shared/services/orders.service';

type LookupField = 'orderId' | 'email';

@Component({
  selector: 'app-order-lookup',
  imports: [ReactiveFormsModule, RouterLink, TranslatePipe],
  templateUrl: './order-lookup.html',
  styleUrl: '../../shared/styles/page.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class OrderLookup {
  private readonly ordersService = inject(OrdersService);
  private readonly guestOrders = inject(GuestOrdersService);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);
  protected readonly auth = inject(AuthService);

  protected readonly form = inject(NonNullableFormBuilder).group({
    orderId: [inject(ActivatedRoute).snapshot.queryParamMap.get('id') ?? '', Validators.required],
    email: ['', [Validators.required, Validators.email]],
  });
  protected readonly submitting = signal(false);
  protected readonly errorKey = signal<string | null>(null);

  protected fieldErrorKey(field: LookupField): string | null {
    const control = this.form.controls[field];
    if (!control.touched || control.valid) return null;
    if (field === 'orderId') return 'LOOKUP.ERRORS.ORDER_ID_REQUIRED';
    return control.hasError('required')
      ? 'CHECKOUT.ERRORS.EMAIL_REQUIRED'
      : 'CHECKOUT.ERRORS.EMAIL_INVALID';
  }

  protected submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const orderId = this.form.controls.orderId.value.trim();
    const email = this.form.controls.email.value.trim();
    this.submitting.set(true);
    this.errorKey.set(null);
    this.ordersService
      .get(orderId, email)
      .pipe(
        finalize(() => this.submitting.set(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (order) => {
          this.guestOrders.remember(order.id, email);
          void this.router.navigate(['/orders', order.id]);
        },
        error: (error: unknown) => {
          const key = orderErrorKey(error);
          this.errorKey.set(key === 'ORDERS.ERRORS.NOT_FOUND' ? 'LOOKUP.ERRORS.NO_MATCH' : key);
        },
      });
  }
}
