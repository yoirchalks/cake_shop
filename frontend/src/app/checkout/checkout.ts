import {
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  inject,
  signal,
} from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';
import { catchError, finalize, forkJoin, of, startWith } from 'rxjs';
import {
  MAX_EMAIL_LENGTH,
  MAX_NAME_LENGTH,
  PHONE_PATTERN,
} from '../auth/auth-validators';
import { FreezerLabel } from '../shared/components/freezer-label/freezer-label';
import { FridayInfo } from '../shared/components/friday-info/friday-info';
import { FulfillmentFields } from '../shared/components/fulfillment-fields/fulfillment-fields';
import {
  createFulfillmentForm,
  toFulfillmentInput,
} from '../shared/components/fulfillment-fields/fulfillment-form';
import { QuantityStepper } from '../shared/components/quantity-stepper/quantity-stepper';
import { orderErrorKey } from '../shared/api-error';
import { injectLocale } from '../shared/locale';
import {
  DeliveryStreet,
  FridayDetails,
  FulfillmentInfo,
  PAYMENT_METHODS,
  PaymentMethod,
  paymentMethodKey,
  PREFERRED_PAYMENT_METHOD,
} from '../shared/models/order';
import { BilingualPipe } from '../shared/pipes/bilingual';
import { LocalDatePipe } from '../shared/pipes/local-date';
import { AuthService } from '../shared/services/auth.service';
import { CartLine, CartService } from '../shared/services/cart.service';
import { GuestOrdersService } from '../shared/services/guest-orders.service';
import { OrdersService } from '../shared/services/orders.service';
import { ShopService } from '../shared/services/shop.service';

interface CheckoutOptions {
  fridays: FridayDetails[];
  fulfillment: FulfillmentInfo;
  streets: DeliveryStreet[];
}

type ContactField = 'name' | 'phone' | 'email';

@Component({
  selector: 'app-checkout',
  imports: [
    ReactiveFormsModule,
    RouterLink,
    TranslatePipe,
    BilingualPipe,
    LocalDatePipe,
    FridayInfo,
    FulfillmentFields,
    QuantityStepper,
    FreezerLabel,
  ],
  templateUrl: './checkout.html',
  styleUrls: ['../shared/styles/page.css', './checkout.css'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Checkout {
  private readonly shop = inject(ShopService);
  private readonly ordersService = inject(OrdersService);
  private readonly guestOrders = inject(GuestOrdersService);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);
  private readonly formBuilder = inject(NonNullableFormBuilder);
  protected readonly auth = inject(AuthService);
  protected readonly cart = inject(CartService);
  protected readonly locale = injectLocale();

  protected readonly options = signal<CheckoutOptions | null>(null);
  protected readonly loadFailed = signal(false);
  protected readonly submitting = signal(false);
  protected readonly submitted = signal(false);
  protected readonly errorKey = signal<string | null>(null);
  protected readonly paymentMethods = PAYMENT_METHODS;
  protected readonly preferredPaymentMethod = PREFERRED_PAYMENT_METHOD;
  protected readonly paymentMethodKey = paymentMethodKey;

  protected readonly fulfillment = createFulfillmentForm(this.formBuilder);
  protected readonly form = this.formBuilder.group({
    friday: ['', Validators.required],
    paymentMethod: this.formBuilder.control<PaymentMethod>(PREFERRED_PAYMENT_METHOD),
    name: ['', [Validators.required, Validators.maxLength(MAX_NAME_LENGTH)]],
    phone: ['', [Validators.required, Validators.pattern(PHONE_PATTERN)]],
    email: ['', [Validators.required, Validators.email, Validators.maxLength(MAX_EMAIL_LENGTH)]],
  });

  private readonly fridayValue = toSignal(
    this.form.controls.friday.valueChanges.pipe(startWith(this.form.controls.friday.value)),
    { requireSync: true },
  );
  protected readonly paymentMethod = toSignal(
    this.form.controls.paymentMethod.valueChanges.pipe(
      startWith(this.form.controls.paymentMethod.value),
    ),
    { requireSync: true },
  );
  private readonly fulfillmentValue = toSignal(
    this.fulfillment.valueChanges.pipe(startWith(this.fulfillment.getRawValue())),
    { requireSync: true },
  );

  protected readonly selectedFriday = computed(
    () => this.options()?.fridays.find((friday) => friday.date === this.fridayValue()) ?? null,
  );
  protected readonly deliveryFeeNis = computed(() =>
    this.fulfillmentValue().method === 'delivery' ? (this.options()?.fulfillment.delivery.feeNis ?? 0) : 0,
  );
  protected readonly estimatedTotalNis = computed(() => this.cart.subtotalNis() + this.deliveryFeeNis());

  constructor() {
    this.loadOptions();
    this.refreshCart();
    this.auth
      .restoreSession()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((user) => {
        if (!user) return;
        // Signed-in orders belong to the account; its email is used and can't be changed here.
        this.form.controls.email.disable();
        this.form.patchValue({
          name: this.form.controls.name.value || user.fullName,
          phone: this.form.controls.phone.value || (user.phone ?? ''),
          email: user.email,
        });
      });
  }

  // Fresh freezer stock caps frozen lines; if it can't load, the server still refuses too many.
  private refreshCart(): void {
    this.shop
      .products()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({ next: (products) => this.cart.syncWithCatalog(products), error: () => undefined });
  }

  protected loadOptions(): void {
    this.loadFailed.set(false);
    forkJoin({
      fridays: this.shop.fridays(),
      fulfillment: this.shop.fulfillment(),
      streets: this.shop.deliveryStreets(),
    })
      .pipe(
        catchError(() => {
          this.loadFailed.set(true);
          return of(null);
        }),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((options) => {
        if (!options) return;
        this.options.set(options);
        if (!this.form.controls.friday.value && options.fridays.length) {
          this.form.controls.friday.setValue(options.fridays[0].date);
        }
      });
  }

  protected lineName(line: CartLine): string {
    return line.name[this.locale()];
  }

  protected setQuantity(line: CartLine, quantity: number): void {
    this.cart.changeQuantity(line.productId, line.fromFreezer, quantity);
  }

  protected remove(line: CartLine): void {
    this.cart.changeQuantity(line.productId, line.fromFreezer, 0);
  }

  protected fieldErrorKey(field: ContactField): string | null {
    const control = this.form.controls[field];
    if (control.disabled || control.valid || !(control.touched || this.submitted())) return null;
    if (control.hasError('required')) return `CHECKOUT.ERRORS.${field.toUpperCase()}_REQUIRED`;
    return `CHECKOUT.ERRORS.${field.toUpperCase()}_INVALID`;
  }

  protected submit(): void {
    this.submitted.set(true);
    this.errorKey.set(null);
    if (this.form.invalid || this.fulfillment.invalid || !this.cart.count()) {
      this.form.markAllAsTouched();
      this.fulfillment.markAllAsTouched();
      return;
    }

    const value = this.form.getRawValue();
    const guestEmail = this.auth.user() ? undefined : value.email.trim();
    this.submitting.set(true);
    this.ordersService
      .create({
        items: this.cart.items().map(({ productId, quantity, fromFreezer }) => ({
          productId,
          quantity,
          fromFreezer,
        })),
        friday: value.friday,
        fulfillment: toFulfillmentInput(this.fulfillment),
        paymentMethod: value.paymentMethod,
        contactName: value.name.trim(),
        contactPhone: value.phone.trim(),
        guestEmail,
        locale: this.locale(),
      })
      .pipe(
        finalize(() => this.submitting.set(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (order) => {
          if (guestEmail) this.guestOrders.remember(order.id, guestEmail);
          this.cart.clear();
          void this.router.navigate(['/orders', order.id]);
        },
        error: (error: unknown) => {
          this.errorKey.set(orderErrorKey(error));
          // Fridays may have closed, or the freezer emptied, while the page was open.
          this.loadOptions();
          this.refreshCart();
        },
      });
  }
}
