import {
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  inject,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import {
  catchError,
  EMPTY,
  finalize,
  firstValueFrom,
  forkJoin,
  map,
  Observable,
  of,
  switchMap,
} from 'rxjs';
import { apiErrorCode, orderErrorKey } from '../../shared/api-error';
import { FridayInfo } from '../../shared/components/friday-info/friday-info';
import { FulfillmentFields } from '../../shared/components/fulfillment-fields/fulfillment-fields';
import {
  createFulfillmentForm,
  toFulfillmentInput,
} from '../../shared/components/fulfillment-fields/fulfillment-form';
import { OrderBadges } from '../../shared/components/order-badges/order-badges';
import { OrderItems } from '../../shared/components/order-items/order-items';
import { injectLocale } from '../../shared/locale';
import {
  DeliveryStreet,
  FridayDetails,
  fulfillmentMethodKey,
  FulfillmentInfo,
  isCashDue,
  Order,
  PaymentConfig,
  shortOrderId,
} from '../../shared/models/order';
import { BilingualPipe } from '../../shared/pipes/bilingual';
import { LocalDatePipe } from '../../shared/pipes/local-date';
import { AuthService } from '../../shared/services/auth.service';
import { GuestOrdersService } from '../../shared/services/guest-orders.service';
import { OrdersService } from '../../shared/services/orders.service';
import { ShopService } from '../../shared/services/shop.service';
import { PaypalButtons } from './paypal-buttons/paypal-buttons';

interface ShopOptions {
  fridays: FridayDetails[];
  fulfillment: FulfillmentInfo;
  streets: DeliveryStreet[];
}

type Editing = 'friday' | 'fulfillment' | null;
type Busy = 'pay' | 'save' | null;

// The API has changed the order, so the page must show its latest state.
const RELOAD_ON_PAYMENT_ERRORS = new Set(['ORDER_CHANGED', 'ORDER_NOT_PAYABLE', 'PAYMENT_REFUNDED']);

@Component({
  selector: 'app-order-detail',
  imports: [
    ReactiveFormsModule,
    RouterLink,
    TranslatePipe,
    BilingualPipe,
    LocalDatePipe,
    FridayInfo,
    FulfillmentFields,
    OrderBadges,
    OrderItems,
    PaypalButtons,
  ],
  templateUrl: './order-detail.html',
  styleUrls: ['../../shared/styles/page.css', './order-detail.css'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class OrderDetail {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly auth = inject(AuthService);
  private readonly ordersService = inject(OrdersService);
  private readonly shop = inject(ShopService);
  private readonly guestOrders = inject(GuestOrdersService);
  private readonly translate = inject(TranslateService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly formBuilder = inject(NonNullableFormBuilder);
  protected readonly locale = injectLocale();

  private guestEmail: string | null = null;
  protected readonly order = signal<Order | null>(null);
  protected readonly options = signal<ShopOptions | null>(null);
  protected readonly loadErrorKey = signal<string | null>(null);
  protected readonly errorKey = signal<string | null>(null);
  protected readonly paymentFailed = signal(false);
  protected readonly paymentConfig = signal<PaymentConfig | null>(null);
  protected readonly paymentLoadFailed = signal(false);
  protected readonly optionsLoadFailed = signal(false);
  protected readonly editing = signal<Editing>(null);
  protected readonly busy = signal<Busy>(null);
  protected readonly showFulfillmentErrors = signal(false);

  protected readonly fridayControl = this.formBuilder.control('', Validators.required);
  protected readonly fulfillment = createFulfillmentForm(this.formBuilder);

  protected readonly shortId = computed(() => shortOrderId(this.order()?.id ?? ''));
  protected readonly methodKey = computed(() =>
    fulfillmentMethodKey(this.order()?.fulfillment.method ?? 'delivery'),
  );
  // Mirrors the API's rules to decide which actions to offer; the API still enforces them.
  private readonly beforeCutoff = computed(() => {
    const order = this.order();
    return order !== null && Date.now() <= Date.parse(order.friday.cutoffAt);
  });
  protected readonly canPay = computed(() => {
    const order = this.order();
    return (
      order?.status === 'awaiting_payment' &&
      order.paymentMethod === 'paypal' &&
      order.paymentStatus !== 'approved' &&
      order.paymentStatus !== 'refunded' &&
      this.beforeCutoff()
    );
  });
  protected readonly canChangeFriday = computed(() => {
    const status = this.order()?.status;
    return (status === 'awaiting_payment' || status === 'confirmed') && this.beforeCutoff();
  });
  protected readonly cashDue = computed(() => {
    const order = this.order();
    return order !== null && isCashDue(order);
  });
  // The fee can change the total, so only orders nobody has paid for yet may change fulfillment.
  protected readonly canChangeFulfillment = computed(() => {
    const status = this.order()?.status;
    const unpaid = status === 'awaiting_payment' || (status === 'confirmed' && this.cashDue());
    return unpaid && this.beforeCutoff();
  });
  protected readonly cutoffPassedUnpaid = computed(
    () => this.order()?.status === 'awaiting_payment' && !this.beforeCutoff(),
  );

  constructor() {
    this.route.paramMap
      .pipe(
        map((params) => params.get('id') ?? ''),
        switchMap((id) => this.loadOrder(id)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((order) => this.order.set(order));

    forkJoin({
      fridays: this.shop.fridays(),
      fulfillment: this.shop.fulfillment(),
      streets: this.shop.deliveryStreets(),
    })
      .pipe(
        catchError(() => {
          this.optionsLoadFailed.set(true);
          return of(null);
        }),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((options) => this.options.set(options));

    this.shop
      .paymentConfig()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (config) => this.paymentConfig.set(config),
        error: () => this.paymentLoadFailed.set(true),
      });
  }

  private loadOrder(id: string): Observable<Order> {
    this.order.set(null);
    this.loadErrorKey.set(null);
    return this.auth.restoreSession().pipe(
      switchMap((user) => {
        this.guestEmail = user ? null : this.guestOrders.emailFor(id);
        if (!user && !this.guestEmail) {
          void this.router.navigate(['/orders/lookup'], { queryParams: { id } });
          return EMPTY;
        }
        return this.ordersService.get(id, this.guestEmail);
      }),
      catchError((error: unknown) => {
        this.loadErrorKey.set(orderErrorKey(error));
        return EMPTY;
      }),
    );
  }

  private run(busy: Busy, request: Observable<Order>, after?: (order: Order) => void): void {
    this.busy.set(busy);
    this.errorKey.set(null);
    request
      .pipe(
        finalize(() => this.busy.set(null)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (order) => {
          this.order.set(order);
          after?.(order);
        },
        error: (error: unknown) => this.errorKey.set(orderErrorKey(error)),
      });
  }

  // Arrow properties so the PayPal buttons can call them without losing `this`.
  protected readonly startPaypal = async (): Promise<string> => {
    const order = this.order();
    if (!order) throw new Error('Order not loaded');
    this.errorKey.set(null);
    this.paymentFailed.set(false);
    try {
      const created = await firstValueFrom(
        this.ordersService.createPaypalOrder(order.id, order.totalNis, this.guestEmail),
      );
      return created.paypalOrderId;
    } catch (error) {
      this.onPaymentError(order.id, error);
      throw error;
    }
  };

  protected readonly approvePaypal = async (): Promise<void> => {
    const order = this.order();
    if (!order) return;
    this.busy.set('pay');
    try {
      const paid = await firstValueFrom(
        this.ordersService.capturePaypalOrder(order.id, this.guestEmail),
      );
      this.order.set(paid);
      this.paymentFailed.set(paid.paymentStatus === 'failed');
    } catch (error) {
      this.onPaymentError(order.id, error);
    } finally {
      this.busy.set(null);
    }
  };

  protected onPaypalError(): void {
    // A failed API call has already set a more specific message.
    if (!this.errorKey()) this.errorKey.set('ORDERS.ERRORS.PAYMENT_ERROR');
  }

  private onPaymentError(orderId: string, error: unknown): void {
    this.errorKey.set(orderErrorKey(error));
    const code = apiErrorCode(error);
    if (code && RELOAD_ON_PAYMENT_ERRORS.has(code)) {
      this.ordersService
        .get(orderId, this.guestEmail)
        .pipe(takeUntilDestroyed(this.destroyRef))
        .subscribe({ next: (order) => this.order.set(order), error: () => undefined });
    }
  }

  protected startEdit(editing: Exclude<Editing, null>): void {
    const order = this.order();
    if (!order) return;
    this.errorKey.set(null);
    this.showFulfillmentErrors.set(false);
    if (editing === 'friday') {
      this.fridayControl.setValue(order.friday.date);
    } else {
      const delivery = order.fulfillment.delivery;
      // The order keeps the street's name, not its ID, so match it back to the current list.
      const street = this.options()?.streets.find(
        (candidate) => delivery && candidate.name.en === delivery.street.en,
      );
      this.fulfillment.reset({
        method: order.fulfillment.method,
        streetId: street?.id ?? '',
        houseNumber: delivery?.houseNumber ?? '',
        apartment: delivery?.apartment ?? '',
        notes: delivery?.notes ?? '',
      });
    }
    this.editing.set(editing);
  }

  protected cancelEdit(): void {
    this.editing.set(null);
  }

  protected saveFriday(): void {
    const order = this.order();
    if (!order || this.fridayControl.invalid) return;
    this.run(
      'save',
      this.ordersService.update(order.id, { friday: this.fridayControl.value }, this.guestEmail),
      () => this.editing.set(null),
    );
  }

  protected saveFulfillment(): void {
    const order = this.order();
    this.showFulfillmentErrors.set(true);
    if (!order || this.fulfillment.invalid) return;
    this.run(
      'save',
      this.ordersService.update(
        order.id,
        { fulfillment: toFulfillmentInput(this.fulfillment) },
        this.guestEmail,
      ),
      () => this.editing.set(null),
    );
  }
}
