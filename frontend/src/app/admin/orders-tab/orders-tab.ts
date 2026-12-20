import { ChangeDetectionStrategy, Component } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';

interface Order {
  id: string;
  customer: string;
  friday: string;
  total: number;
  payment: string;
  status: string;
}

@Component({
  selector: 'app-orders-tab',
  imports: [TranslatePipe],
  templateUrl: './orders-tab.html',
  styleUrls: ['../admin-panel.css'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class OrdersTab {
  protected readonly orders: Order[] = [
    {
      id: '1048',
      customer: 'Dana Levi',
      friday: '26 Dec',
      total: 320,
      payment: 'approved',
      status: 'preparing',
    },
    {
      id: '1047',
      customer: 'Maya Cohen',
      friday: '26 Dec',
      total: 185,
      payment: 'approved',
      status: 'confirmed',
    },
    {
      id: '1046',
      customer: 'Noa Katz',
      friday: '26 Dec',
      total: 240,
      payment: 'awaiting',
      status: 'awaiting_payment',
    },
  ];
}
