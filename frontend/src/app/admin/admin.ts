import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';
import { AccountingTab } from './accounting-tab/accounting-tab';
import { OrdersTab } from './orders-tab/orders-tab';
import { ProductsTab } from './products-tab/products-tab';
import { RecipesTab } from './recipes-tab/recipes-tab';

type AdminTab = 'orders' | 'products' | 'recipes' | 'accounting';

@Component({
  selector: 'app-admin',
  imports: [TranslatePipe, OrdersTab, ProductsTab, RecipesTab, AccountingTab],
  templateUrl: './admin.html',
  styleUrl: './admin.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Admin {
  protected readonly activeTab = signal<AdminTab>('orders');

  protected readonly tabs: AdminTab[] = ['orders', 'products', 'recipes', 'accounting'];

  protected selectTab(tab: AdminTab): void {
    this.activeTab.set(tab);
  }
}
