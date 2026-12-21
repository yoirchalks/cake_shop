import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';
import { AuthService } from '../shared/services/auth.service';
import { ADMIN_LOGIN_PATH } from './admin.guard';
import { AccountingTab } from './accounting-tab/accounting-tab';
import { IngredientsTab } from './ingredients-tab/ingredients-tab';
import { OrdersTab } from './orders-tab/orders-tab';
import { ProductsTab } from './products-tab/products-tab';
import { RecipesTab } from './recipes-tab/recipes-tab';

type AdminTab = 'orders' | 'products' | 'recipes' | 'ingredients' | 'accounting';

@Component({
  selector: 'app-admin',
  imports: [TranslatePipe, OrdersTab, ProductsTab, RecipesTab, IngredientsTab, AccountingTab],
  templateUrl: './admin.html',
  styleUrl: './admin.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Admin {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  protected readonly activeTab = signal<AdminTab>('orders');

  protected readonly tabs: AdminTab[] = [
    'orders',
    'products',
    'recipes',
    'ingredients',
    'accounting',
  ];

  protected selectTab(tab: AdminTab): void {
    this.activeTab.set(tab);
  }

  protected logout(): void {
    this.auth.logout().subscribe(() => void this.router.navigateByUrl(ADMIN_LOGIN_PATH));
  }
}
