import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';
import { orderErrorKey } from '../../shared/api-error';
import { OrderBadges } from '../../shared/components/order-badges/order-badges';
import { injectLocale } from '../../shared/locale';
import { Order, shortOrderId } from '../../shared/models/order';
import { BilingualPipe } from '../../shared/pipes/bilingual';
import { LocalDatePipe } from '../../shared/pipes/local-date';
import { OrdersService } from '../../shared/services/orders.service';

@Component({
  selector: 'app-my-orders',
  imports: [RouterLink, TranslatePipe, BilingualPipe, LocalDatePipe, OrderBadges],
  templateUrl: './my-orders.html',
  styleUrls: ['../../shared/styles/page.css', './my-orders.css'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MyOrders {
  private readonly ordersService = inject(OrdersService);
  private readonly destroyRef = inject(DestroyRef);
  protected readonly locale = injectLocale();
  protected readonly shortOrderId = shortOrderId;

  protected readonly orders = signal<Order[] | null>(null);
  protected readonly errorKey = signal<string | null>(null);

  constructor() {
    this.load();
  }

  protected load(): void {
    this.errorKey.set(null);
    this.ordersService
      .listMine()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (orders) => this.orders.set(orders),
        error: (error: unknown) => this.errorKey.set(orderErrorKey(error)),
      });
  }
}
