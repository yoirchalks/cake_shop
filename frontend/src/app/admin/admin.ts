import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';
import { AccountingTab } from './accounting-tab/accounting-tab';
import { IngredientsTab } from './ingredients-tab/ingredients-tab';
import { OrdersTab } from './orders-tab/orders-tab';
import { ProductsTab } from './products-tab/products-tab';
import { RecipesTab } from './recipes-tab/recipes-tab';
import { StreetsTab } from './streets-tab/streets-tab';

type AdminTab = 'orders' | 'products' | 'recipes' | 'ingredients' | 'streets' | 'accounting';

@Component({
  selector: 'app-admin',
  imports: [TranslatePipe, OrdersTab, ProductsTab, RecipesTab, IngredientsTab, StreetsTab, AccountingTab],
  templateUrl: './admin.html',
  styleUrl: './admin.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Admin {
  protected readonly activeTab = signal<AdminTab>('orders');

  protected readonly tabs: AdminTab[] = [
    'orders',
    'products',
    'recipes',
    'ingredients',
    'streets',
    'accounting',
  ];

  protected selectTab(tab: AdminTab): void {
    this.activeTab.set(tab);
  }
}
