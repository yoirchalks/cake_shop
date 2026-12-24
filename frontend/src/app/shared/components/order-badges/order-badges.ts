import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';
import {
  OrderStatus,
  orderStatusKey,
  PaymentMethod,
  PaymentStatus,
  paymentStatusKey,
} from '../../models/order';

@Component({
  selector: 'app-order-badges',
  imports: [TranslatePipe],
  templateUrl: './order-badges.html',
  styleUrl: './order-badges.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class OrderBadges {
  readonly status = input.required<OrderStatus>();
  readonly paymentStatus = input.required<PaymentStatus>();
  readonly paymentMethod = input.required<PaymentMethod>();

  protected readonly statusKey = computed(() => orderStatusKey(this.status()));
  protected readonly paymentKey = computed(() => paymentStatusKey(this.paymentStatus(), this.paymentMethod()));
}
