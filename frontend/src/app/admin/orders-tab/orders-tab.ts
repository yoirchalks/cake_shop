import { ChangeDetectionStrategy, Component, computed, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { catchError, finalize, Observable, of } from 'rxjs';
import { orderErrorKey } from '../../shared/api-error';
import { OrderBadges } from '../../shared/components/order-badges/order-badges';
import { injectLocale } from '../../shared/locale';
import {
  AdminOrder,
  FridayDetails,
  FULFILLMENT_METHODS,
  isCashDue,
  FulfillmentMethod,
  fulfillmentMethodKey,
  ORDER_STATUSES,
  OrderStatus,
  orderStatusKey,
  PaymentStatus,
  paymentStatusKey,
  shortOrderId,
} from '../../shared/models/order';
import { BilingualPipe } from '../../shared/pipes/bilingual';
import { LocalDatePipe } from '../../shared/pipes/local-date';
import { ShopService } from '../../shared/services/shop.service';
import { AdminOrdersService } from './admin-orders.service';
import { OrderDetails } from './order-details/order-details';
import { ProductionList } from './production-list/production-list';

type LoadState = 'loading' | 'ready' | 'error';

// Unpaid PayPal orders never reach the admin list, so the only unpaid orders shown are cash ones.
const ADMIN_STATUSES = ORDER_STATUSES.filter((status) => status !== 'awaiting_payment');
const ADMIN_PAYMENT_STATUSES: PaymentStatus[] = ['awaiting_payment', 'approved', 'refunded'];

@Component({
  selector: 'app-orders-tab',
  imports: [TranslatePipe, BilingualPipe, LocalDatePipe, OrderBadges, OrderDetails, ProductionList],
  templateUrl: './orders-tab.html',
  styleUrls: ['../admin-panel.css', './orders-tab.css'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class OrdersTab {
  private readonly ordersService = inject(AdminOrdersService);
  private readonly shop = inject(ShopService);
  private readonly translate = inject(TranslateService);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly locale = injectLocale();
  protected readonly statuses = ADMIN_STATUSES;
  protected readonly paymentStatuses = ADMIN_PAYMENT_STATUSES;
  protected readonly methods = FULFILLMENT_METHODS;
  protected readonly statusKey = orderStatusKey;
  protected readonly paymentKey = paymentStatusKey;
  protected readonly methodKey = fulfillmentMethodKey;
  protected readonly shortOrderId = shortOrderId;

  protected readonly orders = signal<AdminOrder[]>([]);
  protected readonly state = signal<LoadState>('loading');
  private readonly upcomingFridays = signal<FridayDetails[]>([]);
  protected readonly friday = signal('');
  protected readonly status = signal<OrderStatus | ''>('');
  protected readonly paymentStatus = signal<PaymentStatus | ''>('');
  protected readonly method = signal<FulfillmentMethod | ''>('');
  protected readonly expandedId = signal<string | null>(null);
  protected readonly busyId = signal<string | null>(null);
  protected readonly actionErrorKey = signal<string | null>(null);
  protected readonly revision = signal(0);

  // Upcoming Fridays plus every Friday that already has orders, newest last.
  protected readonly fridayOptions = computed(() => {
    const byDate = new Map<string, FridayDetails>();
    for (const friday of this.upcomingFridays()) byDate.set(friday.date, friday);
    for (const order of this.orders()) byDate.set(order.friday.date, order.friday);
    return [...byDate.values()].sort((a, b) => a.date.localeCompare(b.date));
  });

  protected readonly filtered = computed(() => {
    const friday = this.friday();
    const status = this.status();
    const paymentStatus = this.paymentStatus();
    const method = this.method();
    return this.orders().filter(
      (order) =>
        (!friday || order.friday.date === friday) &&
        (!status || order.status === status) &&
        (!paymentStatus || order.paymentStatus === paymentStatus) &&
        (!method || order.fulfillment.method === method),
    );
  });

  protected readonly summary = computed(() => {
    const orders = this.filtered();
    const paid = orders.filter(
      (order) => order.paymentStatus === 'approved' && order.status !== 'cancelled',
    );
    const cashDue = orders.filter(isCashDue);
    return {
      count: orders.length,
      cashDueCount: cashDue.length,
      cashDueNis: cashDue.reduce((sum, order) => sum + order.totalNis, 0),
      toPrepare: orders.filter((order) => order.status === 'confirmed' || order.status === 'preparing')
        .length,
      revenue: paid.reduce((sum, order) => sum + order.totalNis, 0),
    };
  });

  constructor() {
    this.load();
    this.shop
      .fridays()
      .pipe(
        catchError(() => of([])),
        takeUntilDestroyed(),
      )
      .subscribe((fridays) => this.upcomingFridays.set(fridays));
  }

  protected load(): void {
    this.state.set('loading');
    this.ordersService
      .list()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (orders) => {
          this.orders.set(orders);
          this.state.set('ready');
          this.revision.update((value) => value + 1);
        },
        error: () => this.state.set('error'),
      });
  }

  protected selectValue(event: Event): string {
    return (event.target as HTMLSelectElement).value;
  }

  protected setFriday(event: Event): void {
    this.friday.set(this.selectValue(event));
  }

  protected setStatus(event: Event): void {
    this.status.set(this.selectValue(event) as OrderStatus | '');
  }

  protected setPaymentStatus(event: Event): void {
    this.paymentStatus.set(this.selectValue(event) as PaymentStatus | '');
  }

  protected setMethod(event: Event): void {
    this.method.set(this.selectValue(event) as FulfillmentMethod | '');
  }

  protected toggle(order: AdminOrder): void {
    this.actionErrorKey.set(null);
    this.expandedId.update((id) => (id === order.id ? null : order.id));
  }

  protected transition(order: AdminOrder, next: OrderStatus): void {
    if (
      next === 'cancelled' &&
      !confirm(this.translate.instant('ADMIN.ORDERS.CANCEL_CONFIRM', { id: shortOrderId(order.id) }))
    ) {
      return;
    }
    this.apply(order, this.ordersService.updateStatus(order.id, next));
  }

  protected markCashPaid(order: AdminOrder): void {
    this.apply(order, this.ordersService.markCashPaid(order.id));
  }

  private apply(order: AdminOrder, request: Observable<AdminOrder>): void {
    this.busyId.set(order.id);
    this.actionErrorKey.set(null);
    request
      .pipe(
        finalize(() => this.busyId.set(null)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (updated) => {
          this.orders.update((orders) =>
            orders.map((current) => (current.id === updated.id ? updated : current)),
          );
          this.revision.update((value) => value + 1);
        },
        error: (error: unknown) => this.actionErrorKey.set(orderErrorKey(error)),
      });
  }
}
