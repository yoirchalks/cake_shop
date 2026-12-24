import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';
import { FridayInfo } from '../../../shared/components/friday-info/friday-info';
import { OrderItems } from '../../../shared/components/order-items/order-items';
import { injectLocale } from '../../../shared/locale';
import {
  AdminOrder,
  OrderStatus,
  orderStatusKey,
  paymentMethodKey,
} from '../../../shared/models/order';
import { BilingualPipe } from '../../../shared/pipes/bilingual';
import { LocalDatePipe } from '../../../shared/pipes/local-date';

@Component({
  selector: 'app-order-details',
  imports: [TranslatePipe, BilingualPipe, LocalDatePipe, FridayInfo, OrderItems],
  templateUrl: './order-details.html',
  styleUrls: ['../../admin-panel.css', './order-details.css'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class OrderDetails {
  readonly order = input.required<AdminOrder>();
  readonly busy = input(false);
  readonly transition = output<OrderStatus>();
  readonly markCashPaid = output();

  protected readonly locale = injectLocale();
  protected readonly statusKey = orderStatusKey;
  protected readonly paymentMethodKey = paymentMethodKey;
}
