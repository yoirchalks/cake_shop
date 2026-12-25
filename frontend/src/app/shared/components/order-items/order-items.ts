import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';
import { FreezerLabel } from '../freezer-label/freezer-label';
import { injectLocale } from '../../locale';
import { Order } from '../../models/order';
import { BilingualPipe } from '../../pipes/bilingual';

@Component({
  selector: 'app-order-items',
  imports: [TranslatePipe, BilingualPipe, FreezerLabel],
  templateUrl: './order-items.html',
  styleUrl: './order-items.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class OrderItems {
  readonly order = input.required<Pick<Order, 'items' | 'subtotalNis' | 'deliveryFeeNis' | 'totalNis'>>();

  protected readonly locale = injectLocale();
}
